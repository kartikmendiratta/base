import { NavLink } from "react-router-dom";

export function NavBar() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-4 py-2 rounded-md text-sm font-semibold transition-colors duration-200 ${
      isActive
        ? "bg-blue-600 text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;



  return (
    <div className="border-b border-slate-200 bg-white sticky top-0 z-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* 1. Main Flex Container: justify-between pushes Logo left and Wallet right */}
        <nav className="flex h-16 items-center justify-between">
          
    

          {/* CENTER: Navigation Links */}
          {/* 'hidden md:flex' hides this on mobile to prevent clustering */}
          <div className="hidden md:flex items-center gap-6"> 
            <NavLink to="/" className={linkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/leaderboard" className={linkClass}>
              Leaderboard
            </NavLink>
            <NavLink to="/profile" className={linkClass}>
              Profile
            </NavLink>
          </div>

        </nav>
      </div>
    </div>
  );
}