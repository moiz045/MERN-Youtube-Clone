import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  HiUpload,
  HiPhotograph,
  HiX,
  HiCheckCircle,
  HiExclamationCircle,
} from "react-icons/hi";
import { toast } from "react-toastify";
import { videoService } from "../services/video.service";

// ── Upload state machine ─────────────────────────────────────────────────────
const S = {
  IDLE: "idle",
  EXTRACTING: "extracting",
  UPLOADING: "uploading",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
};

function titleFromFilename(filename) {
  return filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractVideoThumbnail(videoFile) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const canvas = document.createElement("canvas");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    const objectUrl = URL.createObjectURL(videoFile);
    video.src = objectUrl;
    const cleanup = () => URL.revokeObjectURL(objectUrl);

    video.addEventListener("loadedmetadata", () => {
      video.currentTime = Math.min(
        0.1,
        isFinite(video.duration) && video.duration > 0 ? video.duration / 4 : 0,
      );
    });

    video.addEventListener("seeked", () => {
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      canvas.getContext("2d").drawImage(video, 0, 0);
      cleanup();
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(
              new File([blob], "auto-thumbnail.jpg", { type: "image/jpeg" }),
            );
          } else {
            reject(new Error("Canvas blob generation failed"));
          }
        },
        "image/jpeg",
        0.85,
      );
    });

    video.addEventListener("error", () => {
      cleanup();
      reject(new Error("Video could not be loaded"));
    });
  });
}

export default function UploadPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const videoInputRef = useRef();
  const thumbInputRef = useRef();
  const processingTimerRef = useRef(null);

  const [uploadState, setUploadState] = useState(S.IDLE);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const [videoFile, setVideoFile] = useState(null);
  const [uploadedVideoId, setUploadedVideoId] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [thumbnailChangedByUser, setThumbnailChangedByUser] = useState(false);
  const [thumbRequired, setThumbRequired] = useState(false);

  const [isDragging, setIsDragging] = useState(false);

  // Block page unload during active upload
  useEffect(() => {
    const guard = (e) => {
      if (uploadState === S.UPLOADING || uploadState === S.PROCESSING) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [uploadState]);

  useEffect(() => {
    return () => clearInterval(processingTimerRef.current);
  }, []);

  // Phase 1: POST video + auto-thumbnail + placeholder metadata
  const startUpload = useCallback(async (vFile, thumbFile, titleValue) => {
    setUploadState(S.UPLOADING);
    setProgress(0);
    setError("");

    const fd = new FormData();
    fd.append("videoFile", vFile);
    fd.append("thumbnail", thumbFile);
    const safeTitle = titleValue || titleFromFilename(vFile.name);
    fd.append("title", safeTitle);
    fd.append("description", safeTitle); // placeholder; overwritten by PATCH on Publish

    let transitionedToProcessing = false;

    try {
      const res = await videoService.publishVideo(fd, (evt) => {
        if (!evt.total) return;
        // Map real upload bytes 0→100% to display range 0→80%
        const pct = Math.min(80, Math.round((evt.loaded / evt.total) * 80));
        setProgress(pct);

        // Once all bytes are sent, switch to Processing and animate 80→95
        if (pct >= 80 && !transitionedToProcessing) {
          transitionedToProcessing = true;
          setUploadState(S.PROCESSING);
          processingTimerRef.current = setInterval(() => {
            setProgress((prev) => {
              if (prev >= 95) {
                clearInterval(processingTimerRef.current);
                return 95;
              }
              return +(prev + 0.4).toFixed(1);
            });
          }, 350);
        }
      });

      clearInterval(processingTimerRef.current);
      setProgress(100);
      setUploadState(S.COMPLETED);
      // Accept both response shapes due to backend ApiResponse inconsistency
      const video = res.data?.data ?? res.data?.message;
      setUploadedVideoId(video?._id ?? null);
    } catch (err) {
      clearInterval(processingTimerRef.current);
      setUploadState(S.FAILED);
      const msg =
        err.response?.data?.message ??
        "Upload failed. Check your connection and try again.";
      setError(msg);
      toast.error(msg);
    }
  }, []);

  // Triggered immediately on video file selection
  const handleVideoSelect = useCallback(
    async (file) => {
      if (!file?.type.startsWith("video/")) return;
      setVideoFile(file);
      const autoTitle = titleFromFilename(file.name);
      setTitle(autoTitle);
      setThumbRequired(false);
      setUploadState(S.EXTRACTING);

      try {
        const thumbFile = await extractVideoThumbnail(file);
        setThumbnail(thumbFile);
        setThumbnailPreview(URL.createObjectURL(thumbFile));
        // Auto-start — no button click required
        startUpload(file, thumbFile, autoTitle);
      } catch {
        // Extraction failed — require manual thumbnail before upload can start
        setUploadState(S.IDLE);
        setThumbRequired(true);
        setError(
          "Could not auto-generate thumbnail. Please select a thumbnail image to begin upload.",
        );
      }
    },
    [startUpload],
  );

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setThumbnail(file);
    setThumbnailPreview(URL.createObjectURL(file));
    setThumbnailChangedByUser(true);

    // If waiting for a manual thumbnail, start upload now
    if (thumbRequired && videoFile && uploadState === S.IDLE) {
      setThumbRequired(false);
      setError("");
      startUpload(videoFile, file, title);
    }
  };

  // Phase 2: PATCH with final metadata once upload is done
  const handlePublish = async () => {
    if (!uploadedVideoId) return;
    if (!title.trim()) {
      setError("Please enter a title before publishing.");
      return;
    }
    try {
      setError("");
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("description", description.trim() || title.trim());
      if (thumbnailChangedByUser && thumbnail) {
        fd.append("thumbnail", thumbnail);
      }
      await videoService.updateVideo(uploadedVideoId, fd);
      // Bust all relevant caches so new video appears everywhere instantly
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["videos"] }),
        queryClient.invalidateQueries({ queryKey: ["myVideos"] }),
        queryClient.invalidateQueries({ queryKey: ["studioVideos"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboardStats"] }),
      ]);
      toast.success("Video published successfully!");
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ?? "Could not save details. Please retry.",
      );
    }
  };

  const handleReset = () => {
    clearInterval(processingTimerRef.current);
    setVideoFile(null);
    setUploadedVideoId(null);
    setTitle("");
    setDescription("");
    setThumbnail(null);
    setThumbnailPreview(null);
    setThumbnailChangedByUser(false);
    setThumbRequired(false);
    setUploadState(S.IDLE);
    setProgress(0);
    setError("");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleVideoSelect(file);
  };

  const isActive = uploadState === S.UPLOADING || uploadState === S.PROCESSING;
  const isCompleted = uploadState === S.COMPLETED;
  const isFailed = uploadState === S.FAILED;
  const showForm =
    videoFile && uploadState !== S.IDLE && uploadState !== S.EXTRACTING;

  // ── IDLE / EXTRACTING: full-screen drop zone ─────────────────────────────
  if (!showForm) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
        <h1 className="text-2xl font-semibold mb-1">Upload video</h1>
        <p className="text-yt-muted text-sm mb-8">
          Select a video — upload starts automatically.
        </p>

        {error && (
          <div className="mb-5 w-full max-w-lg bg-red-900/30 border border-red-700 text-red-400 text-sm px-4 py-3 rounded-lg flex items-start gap-2">
            <HiExclamationCircle className="text-lg flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Shown only when auto-thumbnail extraction failed */}
        {thumbRequired && (
          <div className="mb-5 w-full max-w-lg">
            <button
              type="button"
              onClick={() => thumbInputRef.current?.click()}
              className="w-full border-2 border-dashed border-yellow-600 hover:border-yellow-500 bg-yellow-900/10 rounded-xl py-4 text-sm text-yellow-400 transition-colors flex items-center justify-center gap-2"
            >
              <HiPhotograph className="text-xl" />
              Select thumbnail image to continue
            </button>
            <input
              ref={thumbInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleThumbnailChange}
            />
          </div>
        )}

        <div
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onClick={() =>
            uploadState !== S.EXTRACTING && videoInputRef.current?.click()
          }
          className={`w-full max-w-lg h-64 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-4 transition-all select-none ${
            uploadState === S.EXTRACTING
              ? "border-blue-500 bg-blue-500/10 cursor-wait"
              : isDragging
                ? "border-blue-500 bg-blue-500/10 cursor-copy"
                : "border-yt-border hover:border-yt-muted hover:bg-yt-hover/30 cursor-pointer"
          }`}
        >
          {uploadState === S.EXTRACTING ? (
            <>
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-yt-muted">Preparing video…</p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-yt-hover flex items-center justify-center">
                <HiUpload className="text-3xl text-yt-muted" />
              </div>
              <div className="text-center pointer-events-none">
                <p className="font-medium">
                  Drag and drop video files to upload
                </p>
                <p className="text-sm text-yt-muted mt-1">
                  Upload starts the moment you select a file
                </p>
              </div>
              <button
                type="button"
                className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-full text-sm font-medium transition-colors"
              >
                Select file
              </button>
              <p className="text-xs text-yt-muted">
                MP4, WebM, MOV · Up to 2 GB
              </p>
            </>
          )}
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) =>
              e.target.files[0] && handleVideoSelect(e.target.files[0])
            }
          />
        </div>
      </div>
    );
  }

  // ── UPLOAD / FORM view ───────────────────────────────────────────────────
  return (
    <div className="px-4 py-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">Upload video</h1>
        {!isActive && (
          <button
            onClick={handleReset}
            className="text-yt-muted hover:text-white text-sm flex items-center gap-1.5 transition-colors"
          >
            <HiX className="text-base" /> Cancel
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 bg-red-900/30 border border-red-700 text-red-400 text-sm px-4 py-3 rounded-lg flex items-start gap-2">
          <HiExclamationCircle className="text-lg flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── LEFT: Metadata form ─────────────────────────────────── */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Title <span className="text-red-400">*</span>
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              className="w-full bg-yt-surface border border-yt-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="Add a title that describes your video"
            />
            <p className="text-xs text-yt-muted mt-1 text-right">
              {title.length} / 100
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className="w-full bg-yt-surface border border-yt-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 resize-none transition-colors"
              placeholder="Tell viewers about your video"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Thumbnail</label>
            <p className="text-xs text-yt-muted mb-3">
              {thumbnailPreview
                ? "Auto-generated from your video. Hover to replace."
                : "Select a picture that shows what's in your video."}
            </p>
            <div className="flex gap-4 items-start">
              <div
                onClick={() => thumbInputRef.current?.click()}
                className="relative w-44 h-[100px] border-2 border-dashed border-yt-border rounded-lg cursor-pointer overflow-hidden flex-shrink-0 group hover:border-yt-muted transition-colors"
              >
                {thumbnailPreview ? (
                  <>
                    <img
                      src={thumbnailPreview}
                      alt="Thumbnail preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-xs text-white font-medium">
                        Change thumbnail
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-yt-muted">
                    <HiPhotograph className="text-2xl" />
                    <span className="text-xs">Upload thumbnail</span>
                  </div>
                )}
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleThumbnailChange}
                />
              </div>

              {thumbnailChangedByUser && (
                <p className="text-xs pt-1">
                  <span className="text-green-400 font-medium">
                    Custom thumbnail set
                  </span>
                  <br />
                  <span className="text-yt-muted">
                    Will be uploaded when you publish.
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Progress + publish ────────────────────────────── */}
        <div className="flex flex-col gap-4">
          {/* Video preview */}
          <div className="bg-yt-surface border border-yt-border rounded-xl overflow-hidden">
            {thumbnailPreview ? (
              <img
                src={thumbnailPreview}
                alt=""
                className="w-full aspect-video object-cover"
              />
            ) : (
              <div className="w-full aspect-video bg-yt-hover flex items-center justify-center">
                <HiUpload className="text-4xl text-yt-muted opacity-20" />
              </div>
            )}
            <div className="p-3">
              <p className="text-sm font-medium truncate">{videoFile?.name}</p>
              <p className="text-xs text-yt-muted mt-0.5">
                {videoFile
                  ? `${(videoFile.size / 1024 / 1024).toFixed(1)} MB`
                  : ""}
              </p>
            </div>
          </div>

          {/* Progress card */}
          <div className="bg-yt-surface border border-yt-border rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              {uploadState === S.UPLOADING && (
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              )}
              {uploadState === S.PROCESSING && (
                <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              )}
              {isCompleted && (
                <HiCheckCircle className="text-green-500 text-lg" />
              )}
              {isFailed && (
                <HiExclamationCircle className="text-red-500 text-lg" />
              )}

              <span className="text-sm font-medium flex-1">
                {uploadState === S.UPLOADING && "Uploading…"}
                {uploadState === S.PROCESSING && "Processing…"}
                {isCompleted && "Upload complete"}
                {isFailed && "Upload failed"}
              </span>
              <span className="text-sm tabular-nums text-yt-muted">
                {Math.min(100, Math.round(progress))}%
              </span>
            </div>

            {/* Segmented progress bar: blue (uploading) → yellow (processing) → green (done) */}
            <div className="w-full bg-yt-hover rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-500 ${
                  isFailed
                    ? "bg-red-500"
                    : isCompleted
                      ? "bg-green-500"
                      : uploadState === S.PROCESSING
                        ? "bg-yellow-400"
                        : "bg-blue-500"
                }`}
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>

            <p className="text-xs text-yt-muted leading-relaxed">
              {uploadState === S.UPLOADING && "Sending video to server…"}
              {uploadState === S.PROCESSING &&
                "Uploading to cloud storage. This may take a moment."}
              {isCompleted &&
                "Fill in the details and click Publish when ready."}
              {isFailed && "Something went wrong. Please try again."}
            </p>

            {isFailed && (
              <button
                onClick={handleReset}
                className="text-sm text-blue-400 hover:text-blue-300 text-left"
              >
                ↩ Start over
              </button>
            )}
          </div>

          <button
            onClick={handlePublish}
            disabled={!isCompleted || !title.trim()}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition-colors"
          >
            {isActive ? "Upload in progress…" : "Publish video"}
          </button>

          {isActive && (
            <p className="text-xs text-yt-muted text-center -mt-1">
              You can edit title and description while uploading.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
