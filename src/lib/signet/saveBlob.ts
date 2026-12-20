/**
 * A PDF file name from a document's title, in lowercase kebab case
 * ("MatterForge partner onboarding" becomes matterforge-partner-onboarding.pdf),
 * mirroring the API's download names. Accents fold to plain letters and other
 * scripts are kept
 */
export const pdfDownloadName = (title: string): string => {
  const base = title
    .replace(/\.(pdf|docx|png|jpe?g)$/i, "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "document"}.pdf`;
};

/**
 * The file name a `content-disposition` header asks for, or the fallback when
 * it names none.
 */
export const attachmentFilename = (
  disposition: string | null,
  fallback: string,
): string => {
  if (!disposition) return fallback;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded.trim());
    } catch {
      // fall through to the plain name
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(disposition)?.[1];
  return plain?.trim() || fallback;
};

/**
 * Save bytes fetched in the page as a file download. The object URL is local
 * to this page and revoked right after the click, so the file never sits at a
 * shareable address.
 */
export const saveBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  // give the browser a moment to start the download before revoking
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
