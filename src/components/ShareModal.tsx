import { useEffect, useRef, useState } from "react";
import { ImageDown, Link2, XIcon } from "lucide-react";
import { Movie } from "../types/movie";
import { shareImage, shareLink } from "../utils/share";
import { createShareImage } from "../utils/shareImage";

interface ShareModalProps {
  content: Movie;
  onClose: () => void;
}

export default function ShareModal({ content, onClose }: ShareModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // Drawn up front because browsers only open the share sheet straight after a click
  useEffect(() => {
    let url = "";
    let cancelled = false;
    createShareImage(content)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setImage({ blob, url });
      })
      .catch((error) => {
        console.error("Error creating share image:", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [content]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={`Share ${content.title}`}
      className="w-[min(92vw,380px)] rounded-[28px] border border-white/15 bg-ink-900 p-0 text-white backdrop:bg-black/70"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Share</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-neutral-300 hover:bg-white/15 hover:text-white"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {!failed && (
          <div className="mx-auto aspect-[4/5] max-h-[52vh] overflow-hidden rounded-[18px] bg-white/[0.05] ring-1 ring-white/10">
            {image ? (
              <img
                src={image.url}
                alt={`Share card for ${content.title}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="h-full w-full animate-pulse" />
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={async () => {
              await shareLink(
                `${content.title} - MovieZone`,
                `/info/${content.media_type}/${content.id}`
              );
              onClose(); // the dialog would cover the "copied" message
            }}
            className="btn-primary h-11 text-sm"
          >
            <Link2 className="h-4 w-4" />
            Share link
          </button>
          <button
            type="button"
            disabled={!image}
            onClick={async () => {
              if (!image) return;
              await shareImage(image.blob, content.title);
              onClose();
            }}
            className="btn-glass h-11 text-sm disabled:opacity-50"
          >
            <ImageDown className="h-4 w-4" />
            Share image
          </button>
        </div>
      </div>
    </dialog>
  );
}
