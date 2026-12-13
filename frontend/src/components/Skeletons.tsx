export function EventGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse"
        >
          <div className="h-48 w-full bg-slate-200" />
          <div className="p-5 space-y-3">
            <div className="h-4 w-24 rounded-full bg-slate-200" />
            <div className="h-5 w-3/4 rounded bg-slate-200" />
            <div className="h-4 w-1/2 rounded bg-slate-100" />
            <div className="h-4 w-2/3 rounded bg-slate-100" />
            <div className="h-10 w-full rounded-xl bg-slate-200 mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}
