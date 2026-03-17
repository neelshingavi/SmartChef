import { useLocation } from 'react-router-dom';

const titleMap = {
    '/': 'Dashboard',
    '/recipes': 'Recipes',
    '/batch': 'Batch Simulator',
};

export default function Navbar() {
    const { pathname } = useLocation();
    const title = titleMap[pathname] || 'SmartChef AI';

    return (
        <header className="sticky top-0 z-20 glass border-b border-surface-700/40 px-8 py-4 flex items-center justify-between">
            <div>
                <h2 className="text-xl font-bold text-white">{title}</h2>
                <p className="text-xs text-surface-200/50 mt-0.5">Kitchen Quality Intelligence Platform</p>
            </div>
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20">
                    <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
                    <span className="text-xs text-brand-300 font-medium">System Online</span>
                </div>
            </div>
        </header>
    );
}
