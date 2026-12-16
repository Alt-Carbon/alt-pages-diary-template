// The book dialog on the Reading pages: the Sidebar template's Gallery QuickView (shelf/quickview.ts), with
// the 3D book tinted in the cover's colour, the numbers, the whole review and previous/next. The notebook
// (an inline script) asks for a book with a "notebook:book" event; the books come from the same
// /reading/view.json the notebook reads, so the browser fetches it once.
import "./shelf/gallery.css";
import type { Book } from "./shelf/shared";
import { quickView } from "./shelf/quickview";

type Ask = { id: string; order: string[]; owner: string };
let dialog: Promise<ReturnType<typeof quickView>> | null = null;

const load = (owner: string) =>
  fetch("/reading/view.json", { headers: { accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : { reading: [], read: [] }))
    .then((view: { reading?: Book[]; read?: Book[] }) => {
      const keep = (b: Book) => ({ ...b, shelves: (b.shelves || []).filter((s) => s !== "read" && s !== "currently-reading") });
      const books = [...(view.reading || []).map((b) => ({ ...keep(b), now: true })), ...(view.read || []).map(keep)];
      return quickView(books, owner);
    });

addEventListener("notebook:book", async (e) => {
  const { id, order, owner } = (e as CustomEvent<Ask>).detail;
  dialog ??= load(owner);
  const qv = await dialog;
  // The cover on the page that is showing, so the book flies out of it.
  const cover = (b: Book) => [...document.querySelectorAll<HTMLElement>(`[data-book="${CSS.escape(b.id)}"] .cv`)].find((el) => !el.closest(".clone, .measure") && el.getClientRects().length) ?? null;
  qv.open(id, order, cover);
});
