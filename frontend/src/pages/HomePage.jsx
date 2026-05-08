import { useCallback, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import VideoCard, { VideoCardSkeleton } from "../components/video/VideoCard";
import { videoService } from "../services/video.service";
import { useState } from "react";

const CATEGORIES = [
  "All",
  "Music",
  "Gaming",
  "News",
  "Live",
  "Recently uploaded",
  "Watched",
  "New to you",
];

export default function HomePage() {
  const [category, setCategory] = useState("All");
  const loaderRef = useRef(null);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetching,
    isError,
  } = useInfiniteQuery({
    queryKey: ["videos", category],
    queryFn: ({ pageParam }) =>
      videoService.getAllVideos({
        page: pageParam,
        limit: 16,
        sortBy: "createdAt",
        sortType: "desc",
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const d = lastPage?.data?.data;
      if (!d) return undefined;
      return d.currentPage < d.totalPages ? d.currentPage + 1 : undefined;
    },
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  // All pages are in cache; flatMap gives the full accumulated list instantly on remount
  const allVideos =
    data?.pages.flatMap((p) => p?.data?.data?.videos ?? []) ?? [];

  // Infinite scroll observer
  const handleObserver = useCallback(
    (entries) => {
      const [entry] = entries;
      if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [hasNextPage, isFetchingNextPage, fetchNextPage],
  );

  // Attach / detach observer
  const setLoaderRef = useCallback(
    (node) => {
      if (loaderRef.current) return;
      loaderRef.current = node;
      if (!node) return;
      const observer = new IntersectionObserver(handleObserver, {
        threshold: 0.1,
      });
      observer.observe(node);
      loaderRef._observer = observer;
    },
    [handleObserver],
  );

  return (
    <div className="px-4 py-4 max-w-[1280px] mx-auto">
      {/* Category chips */}
      <div className="flex gap-3 overflow-x-auto pb-3 mb-6 scrollbar-hide">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`flex-shrink-0 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              category === cat
                ? "bg-yt-text text-yt-bg"
                : "bg-yt-hover text-yt-text hover:bg-yt-border"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Video grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {allVideos.map((video) => (
          <VideoCard key={video._id} video={video} />
        ))}
        {(isFetching || isFetchingNextPage) &&
          Array.from({ length: 8 }).map((_, i) => (
            <VideoCardSkeleton key={`sk-${i}`} />
          ))}
      </div>

      {isError && (
        <p className="text-center text-yt-muted py-10">
          Failed to load videos. Make sure the backend is running.
        </p>
      )}

      {!hasNextPage && allVideos.length > 0 && (
        <p className="text-center text-yt-muted py-8 text-sm">No more videos</p>
      )}

      <div ref={setLoaderRef} className="h-4" />
    </div>
  );
}
