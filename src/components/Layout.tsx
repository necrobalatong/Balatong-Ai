import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, ShoppingCart, Camera, LogOut, Mic, Target } from 'lucide-react';
import { auth } from '../firebase';
import { useState } from 'react';
import { ScanTaskModal } from './ScanTaskModal';
import { cn } from '../lib/utils';

export function Layout() {
  const [scanModalOpen, setScanModalOpen] = useState(false);

  const handleSignOut = () => {
    auth.signOut();
  };

  const navItems = [
    { to: "/", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/tasks", icon: CheckSquare, label: "Tasks" },
    { to: "/groceries", icon: ShoppingCart, label: "Groceries" },
    { to: "/goals", icon: Target, label: "Goals" },
    { to: "/talk", icon: Mic, label: "Talk Mode" },
  ];

  return (
    <div className="flex bg-[#f5f5f5] min-h-screen font-sans text-gray-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-100 flex flex-col fixed inset-y-0 z-10 hidden md:flex">
        <div className="p-6">
          <h1 className="text-xl font-bold tracking-tight">Balatong Ai</h1>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors text-sm font-medium",
                  isActive ? "bg-gray-100 text-black" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                )
              }
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <button
            onClick={() => setScanModalOpen(true)}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors text-sm font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-900"
          >
            <Camera className="w-5 h-5" />
            <span>Scan Idea</span>
          </button>
        </nav>
        <div className="p-4">
          <button
            onClick={handleSignOut}
            className="flex items-center space-x-3 px-4 py-3 w-full rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile nav (bottom) */}
      <nav className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 flex justify-around p-3 pb-safe z-10 md:hidden overflow-x-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center p-2 min-w-[64px] rounded-lg text-xs flex-shrink-0",
                isActive ? "text-black" : "text-gray-400"
              )
            }
          >
            <item.icon className="w-6 h-6 mb-1" />
            <span>{item.label}</span>
          </NavLink>
        ))}
         <button
            onClick={() => setScanModalOpen(true)}
            className="flex flex-col items-center p-2 min-w-[64px] rounded-lg text-xs text-blue-500 font-medium flex-shrink-0"
          >
            <Camera className="w-6 h-6 mb-1" />
            <span>Scan</span>
          </button>
      </nav>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-6 pb-24 md:pb-6 overflow-y-auto w-full max-w-7xl mx-auto">
        <Outlet />
      </main>

      <ScanTaskModal isOpen={scanModalOpen} onClose={() => setScanModalOpen(false)} />
    </div>
  );
}
