import { Movie } from "../types/movie";
import { tmdbImage } from "./requests";

const WIDTH = 1080;
const HEIGHT = 1350; // 4:5, shown uncropped by the main social apps
const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", Inter, system-ui, sans-serif';

function loadImage(path: string | null, size: "w500" | "w1280") {
  if (!path) return null;
  const image = new Image();
  image.crossOrigin = "anonymous"; // otherwise the canvas can't be exported
  image.src = tmdbImage(path, size);
  return image.decode().then(
    () => image,
    () => null
  );
}

/** Split text into at most maxLines lines, ending with "…" if it doesn't fit. */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  lines.push(line);
  if (lines.length <= maxLines) return lines;
  return [...lines.slice(0, maxLines - 1), `${lines[maxLines - 1]}…`];
}

/** Draw the card people share: backdrop, poster, title and rating. */
export async function createShareImage(content: Movie): Promise<Blob> {
  const [backdrop, poster] = await Promise.all([
    loadImage(content.backdrop_path, "w1280"),
    loadImage(content.poster_path, "w500"),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#050507";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (backdrop) {
    const height = 820;
    const scale = Math.max(WIDTH / backdrop.width, height / backdrop.height);
    const width = backdrop.width * scale;
    ctx.drawImage(backdrop, (WIDTH - width) / 2, 0, width, backdrop.height * scale);
    const fade = ctx.createLinearGradient(0, 0, 0, height);
    fade.addColorStop(0, "rgba(5, 5, 7, 0.45)");
    fade.addColorStop(1, "#050507");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  if (poster) {
    const [width, height, y] = [500, 750, 130];
    const x = (WIDTH - width) / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
    ctx.shadowBlur = 70;
    ctx.shadowOffsetY = 30;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 36);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 36);
    ctx.clip();
    ctx.drawImage(poster, x, y, width, height);
    ctx.restore();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 36);
    ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = `700 68px ${FONT}`;
  const titleLines = wrapText(ctx, content.title, WIDTH - 140, 2);
  let y = 985;
  for (const line of titleLines) {
    ctx.fillText(line, WIDTH / 2, y, WIDTH - 100);
    y += 78;
  }

  ctx.font = `500 34px ${FONT}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.68)";
  const details = [
    content.release_date?.slice(0, 4),
    ...(content.genres?.slice(0, 2).map(({ name }) => name) ?? []),
  ].filter(Boolean);
  ctx.fillText(details.join("  ·  "), WIDTH / 2, y - 12, WIDTH - 140);

  if (content.vote_average > 0) {
    ctx.font = `700 46px ${FONT}`;
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`★ ${content.vote_average.toFixed(1)}`, WIDTH / 2, y + 64);
  }

  ctx.font = `600 30px ${FONT}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.fillText(`MovieZone  ·  ${window.location.host}`, WIDTH / 2, HEIGHT - 52);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed"))),
      "image/jpeg",
      0.9
    )
  );
}
