import toast from "react-hot-toast";

// Closing the share sheet is not a failure
const isDismissed = (error: unknown) =>
  (error as DOMException)?.name === "AbortError";

/** Open the device share sheet, or copy the link where there isn't one. */
export async function shareLink(title: string, path: string) {
  const url = new URL(path, window.location.origin).href;
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    }
  } catch (error) {
    if (isDismissed(error)) return;
    console.error("Error sharing link:", error);
    toast.error("Couldn't share the link");
  }
}

/** Open the device share sheet with the image, or download it where that isn't supported. */
export async function shareImage(blob: Blob, title: string) {
  const name = `${title.replace(/[^\p{L}\p{N}]+/gu, "-")}.jpg`;
  const file = new File([blob], name, { type: blob.type });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title });
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
    toast.success("Image saved");
  } catch (error) {
    if (isDismissed(error)) return;
    console.error("Error sharing image:", error);
    toast.error("Couldn't share the image");
  }
}
