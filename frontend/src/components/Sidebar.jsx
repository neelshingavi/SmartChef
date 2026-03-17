import { NavLink } from 'react-router-dom';

const links = [
    { to: '/', label: 'Dashboard', icon: '📊' },
    { to: '/recipes', label: 'Recipes', icon: '📝' },
    { to: '/batch', label: 'Batch Sim', icon: '⚗️' },
];

export default function Sidebar() {
    return (
        <aside className="fixed left-0 top-0 h-screen w-64 glass border-r border-surface-700/50 flex flex-col z-30">
            {/* Logo */}
            <div className="px-6 py-6 border-b border-surface-700/40">
                <h1 className="text-2xl font-extrabold tracking-tight">
                    <span className="text-gradient">Smart</span>
                    <span className="text-white">Chef</span>
                    <span className="text-brand-400 ml-1 text-sm font-medium align-top">AI</span>
                </h1>
                <p className="text-xs text-surface-200/60 mt-1">Kitchen Quality Intelligence</p>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {links.map((link) => (
                    <NavLink
                        key={link.to}
                        to={link.to}
                        end={link.to === '/'}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group
               ${isActive
                                ? 'bg-brand-500/15 text-brand-400 shadow-glow'
                                : 'text-surface-200/70 hover:text-white hover:bg-surface-700/40'
                            }`
                        }
                    >
                        <span className="text-lg group-hover:scale-110 transition-transform">{link.icon}</span>
                        {link.label}
                    </NavLink>
                ))}
            </nav>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-surface-700/40">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full gradient-brand flex items-center justify-center text-white text-xs font-bold">
                        SC
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-surface-100">SmartChef v1.0</p>
                        <p className="text-xs text-surface-200/50">Production MVP</p>
                    </div>
                </div>
            </div>
        </aside>
    );
}
