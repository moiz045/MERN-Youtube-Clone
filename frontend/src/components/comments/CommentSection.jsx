import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HiTrash, HiPencil, HiThumbUp } from "react-icons/hi";
import { toast } from "react-toastify";
import { commentService } from "../../services/comment.service";
import { likeService } from "../../services/like.service";
import { formatTimeAgo } from "../../utils/formatters";
import useAuthStore from "../../store/authStore";
import Skeleton from "../common/Skeleton";
import LoginRequiredModal from "../common/LoginRequiredModal";

function CommentSkeleton() {
  return (
    <div className="flex gap-3">
      <Skeleton className="w-9 h-9 rounded-full flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-1/4" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}

function CommentItem({ comment, videoId }) {
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);

  const deleteMutation = useMutation({
    mutationFn: () => commentService.deleteComment(comment._id),
    onSuccess: () => {
      queryClient.invalidateQueries(["comments", videoId]);
      toast.success("Comment deleted");
    },
    onError: (err) =>
      toast.error(err.response?.data?.message || "Failed to delete comment"),
  });

  const updateMutation = useMutation({
    mutationFn: () => commentService.updateComment(comment._id, editContent),
    onSuccess: () => {
      queryClient.invalidateQueries(["comments", videoId]);
      setEditing(false);
      toast.success("Comment updated");
    },
    onError: (err) =>
      toast.error(err.response?.data?.message || "Failed to update comment"),
  });

  const likeMutation = useMutation({
    mutationFn: () => likeService.toggleCommentLike(comment._id),
  });

  const isOwner = user?._id === (comment.owner?._id || comment.owner);

  return (
    <div className="flex gap-3 group">
      <div className="w-9 h-9 rounded-full overflow-hidden bg-yt-hover flex-shrink-0">
        {comment.owner?.avatar ? (
          <img
            src={comment.owner.avatar}
            alt={comment.owner.fullname}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-yt-red flex items-center justify-center text-white text-xs font-semibold">
            {comment.owner?.fullname?.[0]?.toUpperCase() || "U"}
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold">
            {comment.owner?.fullname || "User"}
          </span>
          <span className="text-xs text-yt-muted">
            {formatTimeAgo(comment.createdAt)}
          </span>
        </div>
        {editing ? (
          <div className="flex gap-2 mt-1">
            <input
              className="flex-1 bg-transparent border-b border-yt-muted text-sm focus:outline-none focus:border-white"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
            />
            <button
              onClick={() => updateMutation.mutate()}
              className="text-xs text-blue-400 font-medium"
            >
              Save
            </button>
            <button
              onClick={() => setEditing(false)}
              className="text-xs text-yt-muted"
            >
              Cancel
            </button>
          </div>
        ) : (
          <p className="text-sm">{comment.content}</p>
        )}
        <div className="flex items-center gap-3 mt-1">
          {isAuthenticated && (
            <button
              onClick={() => likeMutation.mutate()}
              className="flex items-center gap-1 text-xs text-yt-muted hover:text-yt-text"
            >
              <HiThumbUp />
            </button>
          )}
          {isOwner && !editing && (
            <>
              <button
                onClick={() => setEditing(true)}
                className="text-xs text-yt-muted hover:text-yt-text opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <HiPencil />
              </button>
              <button
                onClick={() => deleteMutation.mutate()}
                className="text-xs text-yt-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <HiTrash />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CommentSection({ videoId }) {
  const { isAuthenticated, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState("");
  const [focused, setFocused] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["comments", videoId],
    queryFn: () => commentService.getVideoComments(videoId),
    enabled: !!videoId,
  });

  const addMutation = useMutation({
    mutationFn: () => commentService.addComment(videoId, newComment),
    onSuccess: () => {
      queryClient.invalidateQueries(["comments", videoId]);
      setNewComment("");
      setFocused(false);
      toast.success("Comment posted");
    },
    onError: (err) =>
      toast.error(err.response?.data?.message || "Failed to post comment"),
  });

  // getVideoComments returns paginatedComments in res.data.message (backend param order bug)
  const rawComments = data?.data?.message;
  const comments = Array.isArray(rawComments?.docs)
    ? rawComments.docs
    : Array.isArray(rawComments)
      ? rawComments
      : [];

  return (
    <div className="mt-6">
      {showLoginModal && (
        <LoginRequiredModal onClose={() => setShowLoginModal(false)} />
      )}

      <h3 className="text-base font-semibold mb-4">
        {comments.length} Comments
      </h3>

      {/* Comment input — visible to all; guests see a prompt */}
      {isAuthenticated ? (
        <div className="flex gap-3 mb-6">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-yt-hover flex-shrink-0">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.fullname}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-yt-red flex items-center justify-center text-white text-xs font-semibold">
                {user?.fullname?.[0]?.toUpperCase()}
              </div>
            )}
          </div>
          <div className="flex-1">
            <input
              type="text"
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onFocus={() => setFocused(true)}
              className="w-full bg-transparent border-b border-yt-border text-sm focus:outline-none focus:border-yt-text pb-1 placeholder-yt-muted"
            />
            {focused && (
              <div className="flex justify-end gap-2 mt-2">
                <button
                  onClick={() => {
                    setFocused(false);
                    setNewComment("");
                  }}
                  className="px-4 py-2 rounded-full text-sm text-yt-muted hover:bg-yt-hover"
                >
                  Cancel
                </button>
                <button
                  onClick={() => newComment.trim() && addMutation.mutate()}
                  disabled={!newComment.trim() || addMutation.isPending}
                  className="px-4 py-2 rounded-full text-sm bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {addMutation.isPending ? "Posting..." : "Comment"}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowLoginModal(true)}
          className="flex items-center gap-2 w-full mb-6 border-b border-yt-border pb-2 text-sm text-yt-muted hover:text-yt-text transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-yt-hover flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-semibold">?</span>
          </div>
          <span>Sign in to add a comment...</span>
        </button>
      )}

      <div className="flex flex-col gap-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <CommentSkeleton key={i} />)
          : comments.map((comment) => (
              <CommentItem
                key={comment._id}
                comment={comment}
                videoId={videoId}
              />
            ))}
      </div>
    </div>
  );
}
