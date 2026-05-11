import { Link } from "react-router-dom";
import { HiX } from "react-icons/hi";

/**
 * Modal shown when a guest user tries to perform a protected action.
 * Usage: <LoginRequiredModal onClose={() => setShow(false)} />
 */
export default function LoginRequiredModal({ onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      onClick={onClose}
    >
      <div
        className="bg-yt-surface border border-yt-border rounded-xl p-6 max-w-sm w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <svg className="w-7 h-7 fill-yt-red" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <h2 className="text-base font-semibold">Sign in required</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-yt-hover transition-colors text-yt-muted hover:text-yt-text"
          >
            <HiX className="text-lg" />
          </button>
        </div>

        <p className="text-sm text-yt-muted mb-6">
          You need to sign in to perform this activity.
        </p>

        <div className="flex flex-col gap-2">
          <Link
            to="/login"
            onClick={onClose}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white text-center font-medium py-2.5 rounded-lg transition-colors text-sm"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            onClick={onClose}
            className="w-full bg-yt-hover hover:bg-yt-border text-yt-text text-center font-medium py-2.5 rounded-lg transition-colors text-sm"
          >
            Create account
          </Link>
          <button
            onClick={onClose}
            className="w-full text-sm text-yt-muted hover:text-yt-text py-2 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
