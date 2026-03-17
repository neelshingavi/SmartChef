import { useState, useEffect } from 'react';
import { getDashboard } from '../services/api';

const statusColor = {
    completed: 'bg-brand-500/20 text-brand-300',
    pending: 'bg-amber-500/20 text-amber-300',
    failed: 'bg-red-500/20 text-red-300',
};

function QualityGauge({ score }) {
    const pct = Math.min(score, 100);
    const color = score >= 85 ? '#22c55e' : score >= 70 ? '#eab308' : '#ef4444';
    const circumference = 2 * Math.PI * 56;
    const offset = circumference - (pct / 100) * circumference;

    return (
        <div className="relative w-36 h-36 mx-auto">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
                <circle cx="64" cy="64" r="56" stroke="#1e293b" strokeWidth="8" fill="none" />
                <circle
                    cx="64" cy="64" r="56"
                    stroke={color}
                    strokeWidth="8"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    style={{ transition: 'stroke-dashoffset 1s ease-out' }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold" style={{ color }}>{score}</span>
                <span className="text-xs text-surface-200/60">Quality Avg</span>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getDashboard()
            .then(res => setStats(res.data))
            .catch(() => setStats(null))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!stats) {
        return (
            <div className="glass-card text-center animate-in">
                <p className="text-surface-200/70">Unable to load dashboard data. Make sure the backend and database are running.</p>
            </div>
        );
    }

    const cards = [
        { label: 'Total Batches', value: stats.total_batches, icon: '📦', accent: 'from-brand-500/20 to-emerald-500/10' },
        { label: 'Completed', value: stats.completed, icon: '✅', accent: 'from-blue-500/20 to-cyan-500/10' },
        { label: 'Pending', value: stats.pending, icon: '⏳', accent: 'from-amber-500/20 to-yellow-500/10' },
    ];

    return (
        <div className="space-y-8 animate-in">
            {/* KPI cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {cards.map((c) => (
                    <div key={c.label} className={`glass-card bg-gradient-to-br ${c.accent} hover:scale-[1.02] transition-transform`}>
                        <div className="flex items-center gap-4">
                            <span className="text-3xl">{c.icon}</span>
                            <div>
                                <p className="text-3xl font-extrabold text-white">{c.value}</p>
                                <p className="text-sm text-surface-200/60">{c.label}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quality gauge + recent batches */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Quality score */}
                <div className="glass-card flex flex-col items-center justify-center">
                    <h3 className="text-sm font-semibold text-surface-200/70 mb-4">Average Quality Score</h3>
                    <QualityGauge score={stats.avg_quality || 0} />
                    <p className="mt-4 text-xs text-surface-200/50">
                        Based on {stats.completed} completed batch{stats.completed !== 1 ? 'es' : ''}
                    </p>
                </div>

                {/* Recent batches */}
                <div className="glass-card lg:col-span-2">
                    <h3 className="text-sm font-semibold text-surface-200/70 mb-4">Recent Batches</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-surface-200/50 border-b border-surface-700/40">
                                    <th className="text-left py-2 font-medium">Recipe</th>
                                    <th className="text-left py-2 font-medium">Qty</th>
                                    <th className="text-left py-2 font-medium">Quality</th>
                                    <th className="text-left py-2 font-medium">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.recent_batches.map((b) => (
                                    <tr key={b.id} className="border-b border-surface-700/20 hover:bg-surface-700/20 transition-colors">
                                        <td className="py-3 text-white font-medium">{b.recipe_name}</td>
                                        <td className="py-3 text-surface-200">{parseFloat(b.target_quantity)}</td>
                                        <td className="py-3">
                                            {b.quality_score != null ? (
                                                <span className={`font-bold ${parseFloat(b.quality_score) >= 85 ? 'text-brand-400' :
                                                        parseFloat(b.quality_score) >= 70 ? 'text-amber-400' : 'text-red-400'
                                                    }`}>
                                                    {parseFloat(b.quality_score)}
                                                </span>
                                            ) : (
                                                <span className="text-surface-200/40 italic">—</span>
                                            )}
                                        </td>
                                        <td className="py-3">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor[b.status] || 'bg-surface-700 text-surface-200'}`}>
                                                {b.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
