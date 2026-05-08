import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { Outlet } from "react-router-dom";
import useSidebarStore from "../../store/sidebarStore";

export default function Layout() {
  const { isCollapsed } = useSidebarStore();

  return (
    <div className="min-h-screen bg-yt-bg">
      <Navbar />
      <Sidebar />
      <main
        className={`pt-14 transition-all duration-200 ${
          isCollapsed ? "md:ml-[72px]" : "md:ml-60"
        }`}
      >
        <Outlet />
      </main>
    </div>
  );
}
