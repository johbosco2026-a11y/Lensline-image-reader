import { useEffect, useMemo, useRef, useState } from "react";

type ScanStatus = "complete" | "processing" | "queued" | "failed";
type ScanMode = "text_primary" | "words_and_object" | "visual_fallback";

type ScanRecord = {
  id: string;
  fileName: string;
  size: string;
  dimensions: string;
  mode: ScanMode;
  category: string;
  summary: string;
  text: string[];
  tags: string[];
  confidence: number;
  status: ScanStatus;
  progress?: number;
  preview?: string;
  accent: string;
};

const initialRecords: ScanRecord[] = [
  {
    id: "1",
    fileName: "IMG_4092.jpg",
    size: "2.4 MB",
    dimensions: "3024 × 4032",
    mode: "text_primary",
    category: "Invoice / Bill",
    summary: "Electricity bill due November 25 for KES 4,350.",
    text: ["KENYA POWER & LIGHTING CO.", "Account No. 849201", "Total Amount Due: KES 4,350.00"],
    tags: ["document", "printed text", "logo"],
    confidence: 0.98,
    status: "complete",
    accent: "#d9ad54",
  },
  {
    id: "2",
    fileName: "screenshot_meeting.png",
    size: "864 KB",
    dimensions: "1179 × 2556",
    mode: "text_primary",
    category: "Chat Screenshot",
    summary: "Conversation confirming Friday's 2 PM meeting at the Riverside Café.",
    text: ["Friday works for me", "Let’s meet at 2 PM", "Riverside Café"],
    tags: ["screenshot", "conversation", "schedule"],
    confidence: 0.95,
    status: "complete",
    accent: "#5f9c8b",
  },
  {
    id: "3",
    fileName: "vitamin_label.jpg",
    size: "1.8 MB",
    dimensions: "2268 × 3024",
    mode: "words_and_object",
    category: "Product Label",
    summary: "Vitamin D3 supplement bottle with 2000 IU dosage instructions.",
    text: ["VITAMIN D3", "2000 IU", "Take one softgel daily"],
    tags: ["bottle", "supplement", "product"],
    confidence: 0.87,
    status: "complete",
    accent: "#b57d65",
  },
  {
    id: "4",
    fileName: "desk_setup.jpg",
    size: "3.1 MB",
    dimensions: "4032 × 3024",
    mode: "visual_fallback",
    category: "Object / Scene",
    summary: "Silver laptop and a lined notebook arranged on a warm wooden desk.",
    text: [],
    tags: ["laptop", "notebook", "desk", "workspace"],
    confidence: 0.82,
    status: "complete",
    accent: "#6d7991",
  },
  {
    id: "5",
    fileName: "conference_badge.png",
    size: "1.1 MB",
    dimensions: "1600 × 1200",
    mode: "text_primary",
    category: "Event Badge",
    summary: "Conference badge for the Future Systems Summit, October 18–20.",
    text: ["FUTURE SYSTEMS", "OCT 18—20", "SAN FRANCISCO"],
    tags: ["event", "badge", "date"],
    confidence: 0.91,
    status: "complete",
    accent: "#865f72",
  },
];

const categoryHints: Array<[RegExp, string, string]> = [
  [
    /invoice|amount due|total|bill|receipt/i,
    "Invoice / Bill",
    "A financial document containing payment or purchase details.",
  ],
  [
    /meeting|monday|tuesday|wednesday|thursday|friday|appointment/i,
    "Schedule / Event",
    "A schedule or conversation containing event details.",
  ],
  [
    /vitamin|ingredients|nutrition|dosage|supplement/i,
    "Product Label",
    "A product label with ingredients or usage information.",
  ],
  [
    /chapter|page|copyright|contents/i,
    "Book Page",
    "A printed page containing long-form reading material.",
  ],
];

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    aperture: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m7.2 4.8 4.6 7.2H21M3.3 9h8.5l-4.6 7.2m1.8 4.5L13.3 13l4.4 7.3" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
        <path d="M5 14v5h14v-5" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 4 4" />
      </>
    ),
    grid: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
    list: (
      <>
        <path d="M9 6h11M9 12h11M9 18h11" />
        <circle cx="4.5" cy="6" r=".6" fill="currentColor" />
        <circle cx="4.5" cy="12" r=".6" fill="currentColor" />
        <circle cx="4.5" cy="18" r=".6" fill="currentColor" />
      </>
    ),
    sliders: (
      <>
        <path d="M4 7h9m4 0h3M4 17h3m4 0h9" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="17" r="2" />
      </>
    ),
    download: (
      <>
        <path d="M12 4v11m0 0 4-4m-4 4-4-4" />
        <path d="M5 19h14" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    check: <path d="m5 12 4 4L19 6" />,
    file: (
      <>
        <path d="M7 3h7l4 4v14H7z" />
        <path d="M14 3v5h5M10 12h5m-5 4h5" />
      </>
    ),
    image: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9" r="1.5" />
        <path d="m4 17 5-5 4 4 2-2 5 5" />
      </>
    ),
    chevron: <path d="m9 6 6 6-6 6" />,
    trash: (
      <>
        <path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7" />
        <path d="M10 11v6m4-6v6" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    spark: (
      <>
        <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4z" />
        <path d="m18 14 .7 2.3L21 17l-2.3.7L18 20l-.7-2.3L15 17l2.3-.7z" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function modeLabel(mode: ScanMode) {
  if (mode === "text_primary") return "Words";
  if (mode === "words_and_object") return "Words + Object";
  return "Visual fallback";
}

function formatBytes(bytes: number) {
  return bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.round(bytes / 1024)} KB`;
}

function downloadFile(content: string, name: string, type: string) {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(new Blob([content], { type }));
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(anchor.href);
}

export default function App() {
  const [records, setRecords] = useState<ScanRecord[]>(initialRecords);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [view, setView] = useState<"list" | "grid">("list");
  const [selectedId, setSelectedId] = useState<string | null>("1");
  const [isDragging, setIsDragging] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wordThreshold, setWordThreshold] = useState(10);
  const [confidenceThreshold, setConfidenceThreshold] = useState(70);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(
    () => () => {
      records.forEach((record) => {
        if (record.preview?.startsWith("blob:")) URL.revokeObjectURL(record.preview);
      });
    },
    [],
  );

  const categories = useMemo(
    () => ["All categories", ...Array.from(new Set(records.map((item) => item.category)))],
    [records],
  );
  const filtered = useMemo(
    () =>
      records.filter((item) => {
        const haystack = [item.fileName, item.category, item.summary, ...item.text, ...item.tags]
          .join(" ")
          .toLowerCase();
        return (
          (category === "All categories" || item.category === category) &&
          haystack.includes(query.toLowerCase())
        );
      }),
    [records, category, query],
  );
  const selected = records.find((item) => item.id === selectedId) ?? null;
  const completeCount = records.filter((item) => item.status === "complete").length;
  const averageConfidence = completeCount
    ? Math.round(
        (records
          .filter((item) => item.status === "complete")
          .reduce((sum, item) => sum + item.confidence, 0) /
          completeCount) *
          100,
      )
    : 0;

  async function addFiles(files: FileList | File[]) {
    const images = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (!images.length) {
      setNotice("Choose PNG, JPG, WEBP, GIF, or BMP images.");
      return;
    }
    const queued: ScanRecord[] = await Promise.all(
      images.map(async (file, index) => {
        const preview = URL.createObjectURL(file);
        const dimensions = await new Promise<string>((resolve) => {
          const image = new Image();
          image.onload = () => resolve(`${image.naturalWidth} × ${image.naturalHeight}`);
          image.onerror = () => resolve("Unknown");
          image.src = preview;
        });
        return {
          id: `${Date.now()}-${index}`,
          fileName: file.name,
          size: formatBytes(file.size),
          dimensions,
          mode: "text_primary",
          category: "Awaiting analysis",
          summary: "Queued for text-first analysis.",
          text: [],
          tags: ["uploaded image"],
          confidence: 0,
          status: "queued",
          progress: 0,
          preview,
          accent: "#5d7c8a",
        };
      }),
    );
    setRecords((current) => [...queued, ...current]);
    setSelectedId(queued[0].id);
    setNotice(`${queued.length} image${queued.length === 1 ? "" : "s"} added to the scan queue.`);
    for (const [index, record] of queued.entries()) {
      await scanFile(images[index], record.id);
    }
  }

  async function scanFile(file: File, id: string) {
    setRecords((current) =>
      current.map((record) =>
        record.id === id
          ? { ...record, status: "processing", summary: "Reading text and reconstructing layout…" }
          : record,
      ),
    );
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", undefined, {
        logger: (message) => {
          if (message.status === "recognizing text") {
            setRecords((current) =>
              current.map((record) =>
                record.id === id
                  ? { ...record, progress: Math.round(message.progress * 100) }
                  : record,
              ),
            );
          }
        },
      });
      const result = await worker.recognize(file);
      await worker.terminate();
      const rawText = result.data.text.trim();
      const lines = rawText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const words = rawText.split(/\s+/).filter(Boolean);
      const confidence = Math.max(0, Math.min(1, result.data.confidence / 100));
      const useVisualFallback =
        words.length < wordThreshold || result.data.confidence < confidenceThreshold;
      const hint = categoryHints.find(([pattern]) => pattern.test(rawText));
      const mode: ScanMode = useVisualFallback
        ? words.length
          ? "words_and_object"
          : "visual_fallback"
        : "text_primary";
      const finalCategory = hint?.[1] ?? (useVisualFallback ? "Image / Visual" : "Text Document");
      const summary =
        hint?.[2] ??
        (lines.length
          ? `Text-led image mentioning “${lines[0].slice(0, 90)}${lines[0].length > 90 ? "…" : ""}”`
          : "Image contains little readable text; routed to the visual fallback track.");
      setRecords((current) =>
        current.map((record) =>
          record.id === id
            ? {
                ...record,
                status: "complete",
                progress: 100,
                mode,
                category: finalCategory,
                summary,
                text: lines.slice(0, 6),
                tags: useVisualFallback
                  ? ["uploaded image", "visual review"]
                  : ["document", "printed text"],
                confidence,
              }
            : record,
        ),
      );
    } catch {
      setRecords((current) =>
        current.map((record) =>
          record.id === id
            ? {
                ...record,
                status: "failed",
                category: "Scan failed",
                summary: "Local OCR could not process this image. Try a clearer or smaller file.",
              }
            : record,
        ),
      );
    }
  }

  function exportData(format: "json" | "csv") {
    const ready = records.filter((item) => item.status === "complete");
    if (format === "json") {
      const data = ready.map((item) => ({
        file_name: item.fileName,
        scan_mode: item.mode,
        category: item.category,
        what_it_is_about: item.summary,
        extracted_text_summary: item.text,
        visual_tags: item.tags,
        confidence: Number(item.confidence.toFixed(2)),
      }));
      downloadFile(JSON.stringify(data, null, 2), "lensline-scan-results.json", "application/json");
    } else {
      const esc = (value: string) => `"${value.replaceAll('"', '""')}"`;
      const rows = [
        ["Image File", "Primary Signal", "Category", "What It Is About", "Confidence"],
        ...ready.map((item) => [
          item.fileName,
          modeLabel(item.mode),
          item.category,
          item.summary,
          `${Math.round(item.confidence * 100)}%`,
        ]),
      ];
      downloadFile(
        rows.map((row) => row.map(esc).join(",")).join("\n"),
        "lensline-scan-results.csv",
        "text/csv",
      );
    }
    setNotice(`Exported ${ready.length} completed scans as ${format.toUpperCase()}.`);
  }

  return (
    <div className="min-h-screen bg-[#f4f3ef] text-[#17211d]">
      <header className="sticky top-0 z-30 border-b border-[#d8d9d3] bg-[#f8f7f3]/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-[1500px] items-center justify-between px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-[10px] bg-[#153f35] text-[#f4cf78]">
              <Icon name="aperture" size={22} />
            </span>
            <div>
              <div className="font-display text-[19px] font-semibold leading-none tracking-[-0.02em]">
                Lensline
              </div>
              <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7b817c]">
                Image intelligence
              </div>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-[#d6d7d1] bg-white px-3 py-1.5 text-xs text-[#646b67] sm:flex">
            <span className="size-1.5 rounded-full bg-[#3d997d] shadow-[0_0_0_3px_#dceee8]" />
            Local OCR ready
          </div>
          <div className="flex items-center gap-2">
            <button
              className="icon-button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open scan settings"
            >
              <Icon name="sliders" />
            </button>
            <button className="primary-button" onClick={() => inputRef.current?.click()}>
              <Icon name="upload" size={17} /> Add images
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-5 py-7 lg:px-8 lg:py-9">
        <section className="mb-7 grid gap-5 xl:grid-cols-[1fr_420px]">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9b7330]">
              <span className="h-px w-6 bg-[#bd9146]" /> Text-first recognition
            </div>
            <h1 className="font-display max-w-2xl text-[36px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[46px]">
              Understand every image in the folder.
            </h1>
            <p className="mt-3 max-w-[640px] text-[15px] leading-6 text-[#69706c]">
              Lensline reads the words first, then routes low-text images to visual analysis.
              Search, inspect, and export clean structured records.
            </p>
          </div>
          <button
            className={`drop-zone ${isDragging ? "is-dragging" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              addFiles(event.dataTransfer.files);
            }}
          >
            <span className="drop-icon">
              <Icon name="upload" />
            </span>
            <span className="text-sm font-semibold">Drop a batch here, or browse</span>
            <span className="text-xs text-[#8b908d]">
              PNG, JPG, WEBP, GIF, BMP · Local processing
            </span>
          </button>
          <input
            ref={inputRef}
            className="hidden"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => event.target.files && addFiles(event.target.files)}
          />
        </section>

        <section className="mb-5 grid grid-cols-2 overflow-hidden rounded-xl border border-[#d9dad4] bg-white md:grid-cols-4">
          {[
            ["Images indexed", records.length.toString(), `${completeCount} complete`],
            [
              "Text-primary",
              records.filter((item) => item.mode === "text_primary").length.toString(),
              "fast path",
            ],
            [
              "Visual fallback",
              records.filter((item) => item.mode === "visual_fallback").length.toString(),
              "context route",
            ],
            ["Avg. confidence", `${averageConfidence}%`, "across completed"],
          ].map(([label, value, note], index) => (
            <div
              key={label}
              className={`px-5 py-4 ${index > 0 ? "border-l border-[#e2e3de]" : ""} ${index > 1 ? "border-t md:border-t-0" : ""}`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#898e8a]">
                {label}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-2xl font-semibold tracking-[-0.03em]">
                  {value}
                </span>
                <span className="text-[11px] text-[#929793]">{note}</span>
              </div>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-[14px] border border-[#d8d9d3] bg-white shadow-[0_12px_45px_rgba(28,43,35,0.05)]">
          <div className="flex flex-col gap-3 border-b border-[#e2e3de] p-3.5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-1 gap-2">
              <label className="search-field">
                <Icon name="search" size={17} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search text, summaries, tags…"
                />
                {query && (
                  <button onClick={() => setQuery("")} aria-label="Clear search">
                    <Icon name="close" size={14} />
                  </button>
                )}
              </label>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="select-field"
                aria-label="Filter category"
              >
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-between gap-2 md:justify-end">
              <span className="mr-2 text-xs text-[#858a86]">{filtered.length} results</span>
              <div className="segmented">
                <button
                  className={view === "list" ? "active" : ""}
                  onClick={() => setView("list")}
                  aria-label="List view"
                >
                  <Icon name="list" size={16} />
                </button>
                <button
                  className={view === "grid" ? "active" : ""}
                  onClick={() => setView("grid")}
                  aria-label="Grid view"
                >
                  <Icon name="grid" size={16} />
                </button>
              </div>
              <div className="relative group">
                <button className="secondary-button">
                  <Icon name="download" size={16} /> Export
                </button>
                <div className="export-menu">
                  <button onClick={() => exportData("json")}>Structured JSON</button>
                  <button onClick={() => exportData("csv")}>Spreadsheet CSV</button>
                </div>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="grid min-h-[320px] place-items-center text-center">
              <div>
                <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#edf0ec] text-[#587267]">
                  <Icon name="search" />
                </span>
                <p className="mt-3 text-sm font-semibold">No matching images</p>
                <p className="mt-1 text-xs text-[#858b87]">Try a different term or category.</p>
              </div>
            </div>
          ) : view === "list" ? (
            <div className="overflow-x-auto">
              <div className="min-w-[900px]">
                <div className="table-head grid grid-cols-[48px_2fr_1.05fr_1.15fr_2.5fr_90px_40px] items-center gap-4 px-4 py-2.5">
                  <span />
                  <span>Image file</span>
                  <span>Primary signal</span>
                  <span>Category</span>
                  <span>What it is about</span>
                  <span>Confidence</span>
                  <span />
                </div>
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`record-row grid w-full grid-cols-[48px_2fr_1.05fr_1.15fr_2.5fr_90px_40px] items-center gap-4 px-4 py-3 text-left ${selectedId === item.id ? "selected" : ""}`}
                  >
                    <Thumbnail item={item} />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold">{item.fileName}</p>
                      <p className="mt-0.5 text-[11px] text-[#8a8f8b]">
                        {item.size} · {item.dimensions}
                      </p>
                    </div>
                    <ModeBadge item={item} />
                    <span className="text-xs font-medium text-[#4e5752]">{item.category}</span>
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-[13px] leading-5 text-[#4e5752]">
                        {item.summary}
                      </p>
                      {item.status === "processing" && (
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#e5e7e2]">
                          <div
                            className="h-full bg-[#bd9146] transition-all"
                            style={{ width: `${item.progress ?? 0}%` }}
                          />
                        </div>
                      )}
                    </div>
                    <Confidence item={item} />
                    <span className="text-[#959a96]">
                      <Icon name="chevron" size={16} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className="grid-card text-left"
                >
                  <div className="relative h-36 overflow-hidden rounded-lg bg-[#e8e7e1]">
                    <Thumbnail item={item} large />
                    <span className="absolute left-2 top-2">
                      <ModeBadge item={item} />
                    </span>
                  </div>
                  <div className="px-1 pb-1 pt-3">
                    <p className="truncate text-[13px] font-semibold">{item.fileName}</p>
                    <p className="mt-1 text-xs font-medium text-[#7b817d]">{item.category}</p>
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#626a65]">
                      {item.summary}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </main>

      {selected && (
        <div
          className="fixed inset-0 z-40 bg-[#0f1d18]/20 backdrop-blur-[2px]"
          onClick={() => setSelectedId(null)}
        >
          <aside className="detail-panel" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#e1e2dd] px-5 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-[#9a7434]">
                  Scan record
                </p>
                <h2 className="mt-1 max-w-[280px] truncate font-display text-lg font-semibold">
                  {selected.fileName}
                </h2>
              </div>
              <button
                className="icon-button"
                onClick={() => setSelectedId(null)}
                aria-label="Close details"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <div
                className="detail-preview"
                style={{
                  background: selected.preview
                    ? undefined
                    : `linear-gradient(145deg, ${selected.accent}25, ${selected.accent}80)`,
                }}
              >
                {selected.preview ? (
                  <img src={selected.preview} alt="" />
                ) : (
                  <DocumentArt item={selected} />
                )}
              </div>
              <div className="mt-5 flex items-start justify-between gap-4">
                <div>
                  <ModeBadge item={selected} />
                  <h3 className="mt-3 font-display text-[22px] font-semibold leading-tight tracking-[-0.02em]">
                    {selected.category}
                  </h3>
                </div>
                <Confidence item={selected} large />
              </div>
              <p className="mt-3 text-sm leading-6 text-[#56605a]">{selected.summary}</p>

              <DetailSection title="Extracted text">
                {selected.text.length ? (
                  selected.text.map((line, index) => (
                    <div key={`${line}-${index}`} className="text-line">
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <p>{line}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs italic text-[#8d928f]">No reliable text was detected.</p>
                )}
              </DetailSection>
              <DetailSection title="Visual tags">
                <div className="flex flex-wrap gap-1.5">
                  {selected.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>
              </DetailSection>
              <DetailSection title="File details">
                <dl className="grid grid-cols-2 gap-y-3 text-xs">
                  <dt className="text-[#909591]">Dimensions</dt>
                  <dd className="text-right font-medium">{selected.dimensions}</dd>
                  <dt className="text-[#909591]">File size</dt>
                  <dd className="text-right font-medium">{selected.size}</dd>
                  <dt className="text-[#909591]">Route</dt>
                  <dd className="text-right font-mono text-[11px]">{selected.mode}</dd>
                </dl>
              </DetailSection>
              <button
                className="danger-button"
                onClick={() => {
                  setRecords((current) => current.filter((item) => item.id !== selected.id));
                  setSelectedId(null);
                }}
              >
                <Icon name="trash" size={16} /> Remove from index
              </button>
            </div>
          </aside>
        </div>
      )}

      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#102019]/35 p-5 backdrop-blur-sm"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-2xl border border-white/60 bg-[#faf9f5] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-[#9a7434]">
                  Conditional router
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold">Scan settings</h2>
              </div>
              <button className="icon-button" onClick={() => setSettingsOpen(false)}>
                <Icon name="close" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#69706c]">
              Images below either threshold are escalated from local text recognition to the visual
              fallback route.
            </p>
            <label className="setting-row">
              <span>
                <b>Minimum word count</b>
                <small>Escalate sparse-text images</small>
              </span>
              <strong>{wordThreshold}</strong>
              <input
                type="range"
                min="1"
                max="30"
                value={wordThreshold}
                onChange={(event) => setWordThreshold(Number(event.target.value))}
              />
            </label>
            <label className="setting-row">
              <span>
                <b>OCR confidence</b>
                <small>Escalate uncertain recognition</small>
              </span>
              <strong>{confidenceThreshold}%</strong>
              <input
                type="range"
                min="40"
                max="95"
                value={confidenceThreshold}
                onChange={(event) => setConfidenceThreshold(Number(event.target.value))}
              />
            </label>
            <div className="mt-6 rounded-xl bg-[#edf1ec] p-3 text-xs leading-5 text-[#59655f]">
              <span className="mr-2 inline-flex text-[#2e745f]">
                <Icon name="spark" size={15} />
              </span>
              OCR runs entirely in your browser. No uploaded image leaves this device.
            </div>
            <button
              className="primary-button mt-5 w-full justify-center"
              onClick={() => {
                setSettingsOpen(false);
                setNotice("Routing thresholds updated.");
              }}
            >
              <Icon name="check" size={16} /> Save settings
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div className="notice">
          <Icon name="check" size={16} />
          {notice}
        </div>
      )}
    </div>
  );
}

function Thumbnail({ item, large = false }: { item: ScanRecord; large?: boolean }) {
  if (large) {
    return item.preview ? (
      <img className="size-full object-cover" src={item.preview} alt="" />
    ) : (
      <div className="grid size-full place-items-center">
        <DocumentArt item={item} />
      </div>
    );
  }
  return (
    <span
      className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-md border border-black/5"
      style={{ backgroundColor: `${item.accent}22` }}
    >
      {item.preview ? (
        <img className="size-full object-cover" src={item.preview} alt="" />
      ) : (
        <Icon name={item.mode === "visual_fallback" ? "image" : "file"} size={20} />
      )}
    </span>
  );
}

function DocumentArt({ item }: { item: ScanRecord }) {
  return (
    <div className="document-art" style={{ color: item.accent }}>
      <span />
      <span />
      <span />
      <b />
    </div>
  );
}

function ModeBadge({ item }: { item: ScanRecord }) {
  const statusClass =
    item.status === "processing" ? "processing" : item.status === "failed" ? "failed" : item.mode;
  return (
    <span className={`mode-badge ${statusClass}`}>
      {item.status === "processing"
        ? `${item.progress ?? 0}% reading`
        : item.status === "queued"
          ? "Queued"
          : item.status === "failed"
            ? "Failed"
            : modeLabel(item.mode)}
    </span>
  );
}

function Confidence({ item, large = false }: { item: ScanRecord; large?: boolean }) {
  if (item.status !== "complete") return <span className="text-[11px] text-[#969b97]">—</span>;
  const value = Math.round(item.confidence * 100);
  return (
    <span className={`confidence ${large ? "large" : ""}`}>
      <i style={{ "--score": `${value * 3.6}deg` } as React.CSSProperties}>
        <em>{value}</em>
      </i>
      {large && <small>confidence</small>}
    </span>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 border-t border-[#e2e3de] pt-5">
      <h4 className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#929792]">
        {title}
      </h4>
      {children}
    </section>
  );
}
