"use client";

import { AnimatePresence, Reorder, motion, useDragControls } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  ExternalLink,
  GripVertical,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";

const STATUS_STYLES = {
  pending: "border-amber/40 bg-amber/10 text-amber-deep",
  approved: "border-hairline bg-ink/5 text-muted-deep",
  rejected: "border-danger/30 bg-danger/5 text-danger",
};

const STATUS_LABEL = {
  pending: "Awaiting review",
  approved: "On the site",
  rejected: "Hidden",
};

const ease = [0.22, 1, 0.36, 1];

/**
 * List of memories with the actions available for each.
 *
 * Rendered for both the review queue and the full archive. The archive passes
 * the reordering handlers and gets a draggable list; the queue does not, since
 * a to-do list has no running order.
 *
 * Dragging and the arrow buttons both exist on purpose. Dragging is quicker
 * for moving something a long way; the arrows are what work with a keyboard,
 * with a screen reader, and on a phone where a drag inside a scrolling page is
 * easy to lose. Neither is a fallback for the other.
 */
export default function MemoryTable({
  memories,
  busyId,
  onApprove,
  onReject,
  onEdit,
  onDelete,
  onMove,
  onReorder,
  onCommitOrder,
  emptyMessage,
}) {
  if (memories.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-hairline bg-paper-raised px-6 py-16 text-center">
        <p className="font-body text-body-md text-muted">{emptyMessage}</p>
      </div>
    );
  }

  const rowProps = { onApprove, onReject, onEdit, onDelete, onMove };
  const canReorder = Boolean(onMove && onReorder);

  if (!canReorder) {
    return (
      <ul className="grid gap-3">
        <AnimatePresence initial={false}>
          {memories.map((memory, index) => (
            <motion.li
              key={memory.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: busyId === memory.id ? 0.55 : 1, y: 0 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              transition={{ duration: 0.28, ease }}
              className="overflow-hidden rounded-lg border border-hairline bg-paper-raised shadow-tribute"
            >
              <RowBody
                memory={memory}
                index={index}
                total={memories.length}
                busy={busyId === memory.id}
                {...rowProps}
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    );
  }

  return (
    <Reorder.Group axis="y" values={memories} onReorder={onReorder} className="grid gap-3">
      {memories.map((memory, index) => (
        <DraggableRow
          key={memory.id}
          memory={memory}
          index={index}
          total={memories.length}
          busy={busyId === memory.id}
          onCommitOrder={onCommitOrder}
          {...rowProps}
        />
      ))}
    </Reorder.Group>
  );
}

function DraggableRow({ memory, busy, onCommitOrder, ...rest }) {
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={memory}
      /*
        The whole row is not a drag surface — it contains links and five
        buttons. Dragging starts only from the grip, so pressing Delete never
        picks the row up by accident.
      */
      dragListener={false}
      dragControls={controls}
      onDragEnd={() => onCommitOrder?.()}
      whileDrag={{ scale: 1.01, zIndex: 20 }}
      transition={{ duration: 0.2, ease }}
      style={{ opacity: busy ? 0.55 : 1 }}
      className="relative overflow-hidden rounded-lg border border-hairline bg-paper-raised shadow-tribute"
    >
      <RowBody
        memory={memory}
        busy={busy}
        dragHandle={
          <button
            type="button"
            onPointerDown={(event) => controls.start(event)}
            aria-label={`Drag "${memory.caption || "this memory"}" to reorder`}
            /* touch-none stops the browser scrolling the page instead of
               starting the drag on a touchscreen. */
            className="cursor-grab touch-none rounded p-1 text-muted-light transition-colors
                       duration-200 hover:text-ink active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        }
        {...rest}
      />
    </Reorder.Item>
  );
}

function RowBody({
  memory,
  index,
  total,
  busy,
  dragHandle,
  onMove,
  onApprove,
  onReject,
  onEdit,
  onDelete,
}) {
  return (
    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
      {onMove && (
        <div className="flex shrink-0 flex-row items-center gap-1 sm:flex-col sm:pt-1">
          {dragHandle}
          <button
            type="button"
            onClick={() => onMove(index, index - 1)}
            disabled={busy || index === 0}
            aria-label={`Move "${memory.caption || "this memory"}" earlier`}
            className="rounded border border-hairline p-1.5 text-muted transition-colors
                       duration-200 hover:border-muted hover:text-ink
                       disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <span className="label-caps w-6 text-center tabular-nums text-muted-light">
            {index + 1}
          </span>
          <button
            type="button"
            onClick={() => onMove(index, index + 1)}
            disabled={busy || index === total - 1}
            aria-label={`Move "${memory.caption || "this memory"}" later`}
            className="rounded border border-hairline p-1.5 text-muted transition-colors
                       duration-200 hover:border-muted hover:text-ink
                       disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Thumbnail */}
      <a
        href={memory.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative block h-28 w-full shrink-0 overflow-hidden rounded bg-paper-deep sm:h-24 sm:w-36"
      >
        {memory.type === "video" ? (
          // A real frame, as in the public ribbon: `#t=0.1` seeks a fraction of
          // a second in, without which some browsers paint nothing at all.
          <video
            src={`${memory.url}#t=0.1`}
            muted
            playsInline
            preload="metadata"
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none h-full w-full bg-scrim object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={memory.url} alt="" className="h-full w-full object-cover" loading="lazy" />
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-ink/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <ExternalLink className="h-4 w-4 text-paper" aria-hidden />
        </span>
      </a>

      {/* Detail */}
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span
            className={`label-caps rounded-sm border px-2 py-0.5 ${
              STATUS_STYLES[memory.status] ?? STATUS_STYLES.pending
            }`}
          >
            {STATUS_LABEL[memory.status] ?? memory.status}
          </span>
          <span className="label-caps text-muted">{memory.category}</span>
          {memory.location && (
            <span className="label-caps text-muted-light">{memory.location}</span>
          )}
        </div>

        {memory.caption ? (
          <p className="font-display text-headline-sm leading-snug text-ink">{memory.caption}</p>
        ) : (
          <p className="font-display text-headline-sm leading-snug text-muted-light">
            No caption
          </p>
        )}

        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 font-body text-body-md text-muted">
          {memory.uploader && (
            <>
              <span>Shared by {memory.uploader}</span>
              <span aria-hidden className="text-muted-light">·</span>
            </>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3 w-3" aria-hidden />
            {formatWhen(memory.createdAt)}
          </span>
        </p>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {memory.status !== "approved" && (
          <Action
            onClick={() => onApprove(memory)}
            disabled={busy}
            tone="approve"
            icon={<Check className="h-3.5 w-3.5" />}
            label={memory.status === "rejected" ? "Restore" : "Approve"}
          />
        )}

        {memory.status === "approved" && (
          <Action
            onClick={() => onReject(memory)}
            disabled={busy}
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            label="Hide"
          />
        )}

        {memory.status === "pending" && (
          <Action
            onClick={() => onReject(memory)}
            disabled={busy}
            icon={<X className="h-3.5 w-3.5" />}
            label="Reject"
          />
        )}

        <Action
          onClick={() => onEdit(memory)}
          disabled={busy}
          icon={<Pencil className="h-3.5 w-3.5" />}
          label="Edit"
        />

        <Action
          onClick={() => onDelete(memory)}
          disabled={busy}
          tone="danger"
          icon={<Trash2 className="h-3.5 w-3.5" />}
          label="Delete"
        />
      </div>
    </div>
  );
}

function Action({ onClick, disabled, icon, label, tone }) {
  const tones = {
    approve: "border-muted-light text-muted-deep hover:border-muted hover:bg-ink/5",
    danger: "border-hairline text-muted hover:border-danger/50 hover:text-danger hover:bg-danger/5",
    default: "border-hairline text-muted hover:border-muted hover:text-ink",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded border px-3 py-2 label-caps
                  transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40
                  ${tones[tone] ?? tones.default}`}
    >
      {icon}
      {label}
    </button>
  );
}

function formatWhen(value) {
  if (!value) return "unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "unknown date";

  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
