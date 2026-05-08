import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HiMenu, HiSearch, HiBell, HiVideoCamera, HiX } from "react-icons/hi";
import useAuthStore from "../../store/authStore";
import useSidebarStore from "../../store/sidebarStore";

export default function Navbar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { toggle } = useSidebarStore();
  const profileRef = useRef(null);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setShowMobileSearch(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setShowProfileMenu(false);
    navigate("/login");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-yt-bg flex items-center justify-between px-4 h-14">
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggle}
          className="p-2 rounded-full hover:bg-yt-hover transition-colors text-xl"
          aria-label="Toggle sidebar"
        >
          <HiMenu />
        </button>
        <Link to="/" className="flex items-center gap-1 select-none">
          <svg className="w-8 h-8 fill-yt-red" viewBox="0 0 24 24">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
          <span className="text-white font-semibold text-lg hidden sm:block">
            YTClone
          </span>
        </Link>
      </div>

      {/* Center – Search */}
      <form
        onSubmit={handleSearch}
        className="hidden sm:flex items-center flex-1 max-w-xl mx-8"
      >
        <div className="flex w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="flex-1 bg-yt-surface border border-yt-border rounded-l-full px-4 py-2 text-sm text-yt-text placeholder-yt-muted focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="px-5 bg-yt-hover border border-l-0 border-yt-border rounded-r-full hover:bg-yt-border transition-colors"
          >
            <HiSearch className="text-yt-muted" />
          </button>
        </div>
      </form>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* Mobile search toggle */}
        <button
          className="sm:hidden p-2 rounded-full hover:bg-yt-hover transition-colors"
          onClick={() => setShowMobileSearch(true)}
        >
          <HiSearch />
        </button>

        {isAuthenticated ? (
          <>
            <Link
              to="/upload"
              className="p-2 rounded-full hover:bg-yt-hover transition-colors"
              title="Upload video"
            >
              <HiVideoCamera className="text-xl" />
            </Link>
            <button className="p-2 rounded-full hover:bg-yt-hover transition-colors relative">
              <HiBell className="text-xl" />
            </button>
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setShowProfileMenu((v) => !v)}
                className="w-8 h-8 rounded-full overflow-hidden border-2 border-transparent hover:border-yt-muted transition-colors"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.fullname}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-yt-red flex items-center justify-center text-white font-semibold text-sm">
                    {user?.fullname?.[0]?.toUpperCase() || "U"}
                  </div>
                )}
              </button>
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-yt-surface border border-yt-border rounded-lg shadow-xl z-50 py-1">
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-yt-border">
                    <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0">
                      {user?.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.fullname}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-yt-red flex items-center justify-center text-white font-semibold text-sm">
                          {user?.fullname?.[0]?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {user?.fullname}
                      </p>
                      <p className="text-xs text-yt-muted truncate">
                        @{user?.username}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/channel/${user?.username}`}
                    onClick={() => setShowProfileMenu(false)}
                    className="block px-4 py-2 text-sm hover:bg-yt-hover transition-colors"
                  >
                    Your channel
                  </Link>
                  <Link
                    to="/dashboard"
                    onClick={() => setShowProfileMenu(false)}
                    className="block px-4 py-2 text-sm hover:bg-yt-hover transition-colors"
                  >
                    YouTube Studio
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="block px-4 py-2 text-sm hover:bg-yt-hover transition-colors"
                  >
                    Settings
                  </Link>
                  <hr className="border-yt-border my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-yt-hover transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-2 border border-blue-400 text-blue-400 px-3 py-1.5 rounded-full text-sm font-medium hover:bg-blue-400/10 transition-colors"
          >
            Sign in
          </Link>
        )}
      </div>

      {/* Mobile search overlay */}
      {showMobileSearch && (
        <div className="absolute inset-0 bg-yt-bg flex items-center px-4 gap-3 sm:hidden">
          <button onClick={() => setShowMobileSearch(false)} className="p-2">
            <HiX className="text-xl" />
          </button>
          <form onSubmit={handleSearch} className="flex flex-1">
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="flex-1 bg-yt-surface border border-yt-border rounded-l-full px-4 py-2 text-sm focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 bg-yt-hover border border-l-0 border-yt-border rounded-r-full"
            >
              <HiSearch className="text-yt-muted" />
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
