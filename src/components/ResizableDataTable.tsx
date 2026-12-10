import React, { useEffect, useMemo, useRef, useState } from "react";
import { GripVertical, RotateCcw } from "lucide-react";
import { useLang } from "../data/i18n";

export interface ResizableColumn<T> {
  id: string;
  label: string;
  defaultWidth?: number;
  minWidth?: number;
  align?: "left" | "right" | "center";
  draggable?: boolean;
  renderHeader?: () => React.ReactNode;
  renderCell: (row: T) => React.ReactNode;
}

interface ResizableDataTableProps<T> {
  tableId: string;
  rows: T[];
  rowKey: (row: T) => string;
  columns: ResizableColumn<T>[];
  rowClassName?: (row: T) => string;
  emptyMessage?: string;
}

interface StoredTableLayout {
  order: string[];
  widths: Record<string, number>;
}

export function ResizableDataTable<T>({
  tableId,
  rows,
  rowKey,
  columns,
  rowClassName,
  emptyMessage,
}: ResizableDataTableProps<T>) {
  const { tr } = useLang();
  const resolvedEmptyMessage =
    emptyMessage ?? tr("No records to display.", "দেখানোর মতো কোনো তথ্য নেই।");
  const storageKey = `counted_table_layout_${tableId}`;
  const defaultOrder = useMemo(() => columns.map((c) => c.id), [columns]);
  const defaultWidths = useMemo(() => {
    const map: Record<string, number> = {};
    columns.forEach((c) => {
      map[c.id] = c.defaultWidth ?? 150;
    });
    return map;
  }, [columns]);

  const [colOrder, setColOrder] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredTableLayout;
        if (Array.isArray(parsed.order) && parsed.order.length > 0) {
          const valid = parsed.order.filter((id) => defaultOrder.includes(id));
          const missing = defaultOrder.filter((id) => !valid.includes(id));
          return [...valid, ...missing];
        }
      }
    } catch {
      // ignore storage errors
    }
    return defaultOrder;
  });

  const [colWidths, setColWidths] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredTableLayout;
        if (parsed.widths && typeof parsed.widths === "object") {
          return { ...defaultWidths, ...parsed.widths };
        }
      }
    } catch {
      // ignore storage errors
    }
    return defaultWidths;
  });

  const [dragColId, setDragColId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);
  const resizingRef = useRef<{
    colId: string;
    startX: number;
    startW: number;
    minW: number;
  } | null>(null);

  useEffect(() => {
    setColOrder((prev) => {
      const valid = prev.filter((id) => defaultOrder.includes(id));
      const missing = defaultOrder.filter((id) => !valid.includes(id));
      const next = [...valid, ...missing];
      return next.length === prev.length && next.every((v, i) => v === prev[i])
        ? prev
        : next;
    });
  }, [defaultOrder]);

  useEffect(() => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          order: colOrder,
          widths: colWidths,
        } satisfies StoredTableLayout),
      );
    } catch {
      // ignore quota warnings
    }
  }, [storageKey, colOrder, colWidths]);

  const orderedColumns = useMemo(() => {
    const map = new Map(columns.map((c) => [c.id, c]));
    return colOrder
      .map((id) => map.get(id))
      .filter(Boolean) as ResizableColumn<T>[];
  }, [columns, colOrder]);

  const isCustomized = useMemo(() => {
    const orderChanged =
      colOrder.length !== defaultOrder.length ||
      colOrder.some((id, i) => id !== defaultOrder[i]);
    const widthChanged = columns.some(
      (c) => (colWidths[c.id] ?? defaultWidths[c.id]) !== defaultWidths[c.id],
    );
    return orderChanged || widthChanged;
  }, [colOrder, defaultOrder, columns, colWidths, defaultWidths]);

  const handleResetLayout = () => {
    setColOrder(defaultOrder);
    setColWidths(defaultWidths);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const handleResizeStart = (
    e: React.PointerEvent<HTMLDivElement>,
    col: ResizableColumn<T>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const startW = colWidths[col.id] ?? col.defaultWidth ?? 150;
    resizingRef.current = {
      colId: col.id,
      startX: e.clientX,
      startW,
      minW: col.minWidth ?? 72,
    };

    const onPointerMove = (moveEvent: PointerEvent) => {
      const active = resizingRef.current;
      if (!active) return;
      const delta = moveEvent.clientX - active.startX;
      const nextWidth = Math.max(
        active.minW,
        Math.min(640, active.startW + delta),
      );
      setColWidths((prev) => ({
        ...prev,
        [active.colId]: Math.round(nextWidth),
      }));
    };

    const onPointerUp = () => {
      resizingRef.current = null;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const handleColumnDrop = (targetId: string) => {
    if (!dragColId || dragColId === targetId) {
      setDragColId(null);
      setDragOverColId(null);
      return;
    }
    const targetCol = columns.find((c) => c.id === targetId);
    if (targetCol?.draggable === false) {
      setDragColId(null);
      setDragOverColId(null);
      return;
    }
    setColOrder((prev) => {
      const copy = [...prev];
      const fromIdx = copy.indexOf(dragColId);
      const toIdx = copy.indexOf(targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
    setDragColId(null);
    setDragOverColId(null);
  };

  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
        {resolvedEmptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400 dark:text-zinc-500">
        <span>
          {tr(
            "Drag column headers to reorder · Drag column borders to resize",
            "কলামের স্থান বদলাতে হেডার টেনে নিন · প্রস্থ বদলাতে প্রান্ত টানুন",
          )}
        </span>
        {isCustomized && (
          <button
            type="button"
            onClick={handleResetLayout}
            className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-medium hover:underline whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{tr("Reset Columns", "কলাম রিসেট")}</span>
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-zinc-200/80 dark:border-zinc-800/80">
        <table className="w-full table-fixed text-left border-collapse text-sm">
          <colgroup>
            {orderedColumns.map((col) => (
              <col
                key={col.id}
                style={{
                  width: `${colWidths[col.id] ?? col.defaultWidth ?? 150}px`,
                }}
              />
            ))}
          </colgroup>
          <thead className="bg-zinc-50/80 dark:bg-zinc-950/60">
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
              {orderedColumns.map((col) => {
                const canDrag = col.draggable !== false;
                const isDropTarget =
                  dragOverColId === col.id && dragColId !== col.id;
                return (
                  <th
                    key={col.id}
                    draggable={canDrag}
                    onDragStart={() => canDrag && setDragColId(col.id)}
                    onDragOver={(e) => {
                      if (!canDrag) return;
                      e.preventDefault();
                      setDragOverColId(col.id);
                    }}
                    onDragLeave={() =>
                      setDragOverColId((prev) =>
                        prev === col.id ? null : prev,
                      )
                    }
                    onDrop={() => handleColumnDrop(col.id)}
                    onDragEnd={() => {
                      setDragColId(null);
                      setDragOverColId(null);
                    }}
                    className={`group relative select-none py-2.5 px-3 font-medium transition-colors ${
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                          ? "text-center"
                          : "text-left"
                    } ${canDrag ? "cursor-grab active:cursor-grabbing" : ""} ${
                      isDropTarget
                        ? "border-l-2 border-teal-600 bg-teal-50/40 dark:bg-teal-950/30"
                        : ""
                    } ${dragColId === col.id ? "opacity-45" : ""}`}
                  >
                    <div
                      className={`flex items-center gap-1.5 min-w-0 ${
                        col.align === "right"
                          ? "justify-end"
                          : col.align === "center"
                            ? "justify-center"
                            : "justify-start"
                      }`}
                    >
                      {canDrag && (
                        <GripVertical className="w-3 h-3 text-zinc-300 dark:text-zinc-700 group-hover:text-teal-600 shrink-0 transition-colors" />
                      )}
                      <span className="truncate">
                        {col.renderHeader ? col.renderHeader() : col.label}
                      </span>
                    </div>

                    {/* Excel-style Column Width Resize Handle */}
                    <div
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`Resize ${col.label} column`}
                      onPointerDown={(e) => handleResizeStart(e, col)}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 top-1 bottom-1 w-1.5 cursor-col-resize rounded-full hover:bg-teal-600/60 active:bg-teal-600 transition-colors"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className={`hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors ${
                  rowClassName ? rowClassName(row) : ""
                }`}
              >
                {orderedColumns.map((col) => (
                  <td
                    key={col.id}
                    className={`py-3 px-3 align-middle overflow-hidden ${
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                          ? "text-center"
                          : "text-left"
                    }`}
                  >
                    {col.renderCell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
