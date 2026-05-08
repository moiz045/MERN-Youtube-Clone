import { Link, useLocation } from "react-router-dom";
import {
  HiHome,
  HiClock,
  HiHeart,
  HiCollection,
  HiVideoCamera,
  HiTrendingUp,
  HiMusicNote,
  HiViewGrid,
  HiUsers,
  HiBookmark,
  HiCog,
  HiX,
} from "react-icons/hi";
import { MdSubscriptions, MdOutlineVideoLibrary } from "react-icons/md";
import useAuthStore from "../../store/authStore";
import useSidebarStore from "../../store/sidebarStore";

const mainLinks = [
  { to: "/", icon: HiHome, label: "Home" },
  {
    to: "/subscriptions",
    icon: MdSubscriptions,
    label: "Subscriptions",
    auth: true,
  },
];

const libraryLinks = [
  { to: "/history", icon: HiClock, label: "History", auth: true },
  { to: "/liked-videos", icon: HiHeart, label: "Liked videos", auth: true },
  { to: "/watch-later", icon: HiBookmark, label: "Watch later", auth: true },
  { to: "/playlists", icon: HiCollection, label: "Playlists", auth: true },
  { to: "/your-videos", icon: HiVideoCamera, label: "Your videos", auth: true },
];

const exploreLinks = [
  { to: "/explore/trending", icon: HiTrendingUp, label: "Trending" },
  { to: "/explore/music", icon: HiMusicNote, label: "Music" },
  { to: "/explore/gaming", icon: HiViewGrid, label: "Gaming" },
  { to: "/explore/sports", icon: HiUsers, label: "Sports" },
];

function NavItem({ to, icon: Icon, label, collapsed, onClick }) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center gap-4 px-3 py-2.5 rounded-lg transition-colors text-sm ${
        isActive
          ? "bg-yt-hover font-medium text-yt-text"
          : "text-yt-muted hover:bg-yt-hover hover:text-yt-text"
      } ${collapsed ? "justify-center px-3" : ""}`}
      title={collapsed ? label : undefined}
    >
      <Icon className="text-xl flex-shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}

export default function Sidebar() {
  const { isAuthenticated, user } = useAuthStore();
  const { isCollapsed, isMobileOpen, closeMobile } = useSidebarStore();

  const sidebarContent = (collapsed) => (
    <nav className="flex flex-col h-full py-2 overflow-y-auto">
      <div className="px-2">
        {mainLinks.map((link) => {
          if (link.auth && !isAuthenticated) return null;
          return (
            <NavItem
              key={link.to}
              {...link}
              collapsed={collapsed}
              onClick={closeMobile}
            />
          );
        })}
      </div>

      {isAuthenticated && (
        <>
          {!collapsed && (
            <p className="px-5 pt-4 pb-1 text-xs font-semibold text-yt-muted uppercase tracking-wider">
              Library
            </p>
          )}
          {collapsed && <hr className="border-yt-border my-2 mx-2" />}
          <div className="px-2">
            {libraryLinks.map((link) => (
              <NavItem
                key={link.to}
                {...link}
                collapsed={collapsed}
                onClick={closeMobile}
              />
            ))}
          </div>
        </>
      )}

      {!collapsed && <hr className="border-yt-border my-3 mx-3" />}
      {collapsed && <hr className="border-yt-border my-2 mx-2" />}

      {!collapsed && (
        <p className="px-5 pb-1 text-xs font-semibold text-yt-muted uppercase tracking-wider">
          Explore
        </p>
      )}
      <div className="px-2">
        {exploreLinks.map((link) => (
          <NavItem
            key={link.to}
            {...link}
            collapsed={collapsed}
            onClick={closeMobile}
          />
        ))}
      </div>

      {!collapsed && <hr className="border-yt-border my-3 mx-3" />}
      {collapsed && <hr className="border-yt-border my-2 mx-2" />}
      <div className="px-2">
        <NavItem
          to="/settings"
          icon={HiCog}
          label="Settings"
          collapsed={collapsed}
          onClick={closeMobile}
        />
      </div>
    </nav>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden md:flex flex-col fixed left-0 top-14 bottom-0 bg-yt-bg z-40 transition-all duration-200 ${
          isCollapsed ? "w-[72px]" : "w-60"
        }`}
      >
        {sidebarContent(isCollapsed)}
      </aside>

      {/* Mobile sidebar overlay */}
      {isMobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/60 z-40 md:hidden"
            onClick={closeMobile}
          />
          <aside className="fixed left-0 top-0 bottom-0 w-64 bg-yt-bg z-50 md:hidden flex flex-col">
            <div className="flex items-center gap-4 px-4 h-14 border-b border-yt-border flex-shrink-0">
              <button
                onClick={closeMobile}
                className="p-2 rounded-full hover:bg-yt-hover"
              >
                <HiX className="text-xl" />
              </button>
              <span className="font-semibold">YTClone</span>
            </div>
            {sidebarContent(false)}
          </aside>
        </>
      )}
    </>
  );
}
