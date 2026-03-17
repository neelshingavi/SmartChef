import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Recipes from './pages/Recipes';
import BatchSimulator from './pages/BatchSimulator';

export default function App() {
    return (
        <BrowserRouter>
            <div className="flex min-h-screen">
                <Sidebar />
                <div className="flex-1 ml-64 flex flex-col">
                    <Navbar />
                    <main className="flex-1 p-8 overflow-y-auto">
                        <Routes>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/recipes" element={<Recipes />} />
                            <Route path="/batch" element={<BatchSimulator />} />
                        </Routes>
                    </main>
                </div>
            </div>
        </BrowserRouter>
    );
}
