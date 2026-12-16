// One Reading spread. Keep the rest of the shelf out of the page-turn clones.
function readingShelf() {
  const phone = () => matchMedia("(max-width:760px)").matches;
  const slip = $(".review-slip");
  const ranked = DATA.books.slice().sort((a, b) => (b.readAt || b.started).localeCompare(a.readAt || a.started));
  const reviewed = ranked.filter((b) => b.review.trim());
  const picks = reviewed.length ? reviewed : ranked;
  const account = DATA.goodreads.match(/(?:user\/show\/|review\/list(?:_rss)?\/|^)(\d+)/)?.[1] || DATA.shelfId;
  const address = /^\d+$/.test(account)
    ? "https://www.goodreads.com/review/list/" + account
    : /^(?:https?:\/\/)?(?:www\.)?goodreads\.com\/[\w.-]+/.test(DATA.goodreads)
      ? DATA.goodreads.replace(/^(?:https?:\/\/)?/, "https://")
      : "";
  const shelfLink = address
    ? `<a href="${esc(address)}" target="_blank" rel="noopener noreferrer">Full shelf on Goodreads ↗</a>`
    : "";
  let books = [],
    openAt = -1;
  const plain = (text) => text.replace(/\s+/g, " ").trim();
  const mainTitle = (b) => esc(b.title.split(/: | \(/)[0]);
  const date = (b) => {
    const [y, m, d] = (b.readAt || b.started).split("-");
    if (!m) return y;
    return [d && Number(d), MONTHS.slice((m - 1) * 3, m * 3), y].filter(Boolean).join(" ");
  };
  const rating = (b) =>
    b.rating
      ? `<span class="ink-stars" aria-label="${b.rating} out of 5 stars">${"★".repeat(b.rating)}<i>${"★".repeat(5 - b.rating)}</i></span>`
      : "";
  const cover = (b, large = false) => {
    const url = large ? b.cover : b.cover.replace(/\._S[XY]\d+_\./, "._SX160_.");
    return `<span class="paper-book"><span>${mainTitle(b)}</span>${url ? `<img alt="" loading="${large ? "eager" : "lazy"}" decoding="async" src="${esc(url)}">` : ""}</span>`;
  };
  const stamp = (b) => (b.open ? '<span class="reading-now">Reading now</span>' : b.readAt ? "Finished" : "Shelved");
  const note = (b) => (b.review ? `<span class="excerpt">${esc(plain(b.review).slice(0, 330))}</span>` : "");

  function entry(b) {
    const action = b.review ? "My review" : "Book details";
    return `<button type="button" class="book-hit" data-field="site.goodreads" data-pick="${esc(b.id)}" aria-haspopup="dialog" aria-label="${action} — ${esc(b.title)} by ${esc(b.author)}">
      ${cover(b)}<span class="book-text"><time>${esc(date(b))}</time><strong>${mainTitle(b)}</strong>
      <span class="s-author">${esc(b.author)}</span>${rating(b) || `<span class="s-status">${stamp(b)}</span>`}
      ${note(b)}<span class="review-action">${action}</span></span>
    </button>`;
  }
  const title = `<div class="s-heading">Reading</div>${DATA.reading.intro ? `<p data-field="reading.intro">${esc(DATA.reading.intro)}</p>` : ""}`;
  const summary = `<div class="s-summary"><span>${reviewed.length ? "Recent reviews" : "Recent books"}</span>${shelfLink}</div>`;
  const ledger = (list) => list.length ? `<div class="ledger">${list.map(entry).join("")}</div>` : "";
  function spread(height, links) {
    books = picks.slice(0, height < 492 ? 4 : 6);
    const half = Math.ceil(books.length / 2);
    const page = (header, list, extra = "") => ({
      html: `<div class="shelf-page"><header class="s-tools">${header}</header>${ledger(list)}</div>${extra}`,
      anchors: [],
    });
    return [page(title, books.slice(0, half)), page(summary, books.slice(half), links)];
  }
  function mobile() {
    books = picks.slice(0, 6);
    return `<div class="pocket"><header class="s-tools">${title}${summary}</header>${ledger(books)}${shelfLink}</div>`;
  }
  function detail(b) {
    const content = b.review
      ? b.review
          .trim()
          .split(/\n\s*\n/)
          .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
          .join("")
      : "";
    const link = /^https?:\/\//.test(b.url)
      ? `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">Goodreads ↗</a>`
      : "";
    return `<div class="note-body ${b.review ? "" : "brief"}">
      <header>${cover(b, true)}<div><div class="note-date">${stamp(b)} ${esc(date(b))}</div>
      <h2 id="slip-title">${esc(b.title)}</h2>
      <div class="s-author">${esc(b.author)}</div>${rating(b)}</div></header>
      ${b.review ? '<div class="shelf-label">My review</div>' + content : ""}
      <div class="s-source">${b.pages ? esc(b.pages) + " pages" : ""} ${link}</div>
      </div>`;
  }
  const hit = (b) =>
    document.querySelector(`#lp [data-pick="${CSS.escape(b.id)}"], .page.show [data-pick="${CSS.escape(b.id)}"]`);
  function animate(el, frames, ms = 220) {
    if (!reducedMotion()) return el.animate(frames, { duration: ms, easing: "cubic-bezier(.2,.8,.25,1)" });
  }
  function showBook(i) {
    if (!books[i]) return;
    const b = books[i],
      opening = !slip.open;
    const from = hit(b)?.querySelector(".paper-book")?.getBoundingClientRect();
    openAt = i;
    slip.innerHTML = `<div class="slip-paper ${b.review ? "" : "short"}">
      <button class="slip-close" aria-label="Close book" autofocus>×</button>
      <div class="slip-scroll" tabindex="0">${detail(b)}</div>
      <footer><button data-step="-1" aria-label="Previous book" ${i === 0 ? "disabled" : ""}>← Prev</button>
        <span aria-live="polite">${i + 1} of ${books.length}</span>
        <button data-step="1" aria-label="Next book" ${i === books.length - 1 ? "disabled" : ""}>Next →</button>
      </footer></div>`;
    if (opening) slip.showModal();
    $(".slip-close", slip).focus({ preventScroll: true });
    const image = $(".paper-book", slip);
    const to = image.getBoundingClientRect();
    if (opening && from && from.width && !phone()) {
      animate(
        image,
        [
          { transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.width / to.width})` },
          { transform: "perspective(900px) rotateY(-12deg) rotateZ(-3deg)" },
        ],
        270,
      );
    }
    animate(
      $(".note-body>header>div", slip),
      [
        { opacity: 0, transform: "translateY(7px)" },
        { opacity: 1, transform: "none" },
      ],
      180,
    );
  }
  function dismiss() {
    if (!slip.open) return;
    const b = books[openAt];
    const button = b && hit(b);
    const image = $(".paper-book", slip);
    const destinationCover = button?.querySelector(".paper-book");
    const from = image.getBoundingClientRect(),
      to = destinationCover?.getBoundingClientRect();
    slip.close();
    openAt = -1;
    if (!button) return;
    button.focus({ preventScroll: true });
    if (phone()) button.scrollIntoView({ block: "nearest" });
    else if (to?.width && !reducedMotion()) {
      // The page clips its children. Fly a temporary copy above the whole
      // notebook so a return across the wire stays visible until it lands.
      const returning = image.cloneNode(true);
      returning.setAttribute("aria-hidden", "true");
      returning.style.cssText = `position:fixed;pointer-events:none;z-index:500;left:${to.x}px;top:${to.y}px;width:${to.width}px;height:${to.height}px`;
      document.body.append(returning);
      destinationCover.animate([{ opacity: 0 }, { opacity: 0 }, { opacity: 1 }], { duration: 220 });
      const flight = animate(
        returning,
        [
          {
            transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.width / to.width}) rotateZ(-3deg)`,
          },
          { transform: "none" },
        ],
        220,
      );
      flight.onfinish = flight.oncancel = () => returning.remove();
    }
  }
  slip.addEventListener("cancel", (e) => {
    e.preventDefault();
    dismiss();
  });
  slip.addEventListener("click", (e) => {
    const step = e.target.closest("[data-step]");
    if (step) showBook(openAt + Number(step.dataset.step));
    if (e.target === slip || e.target.closest(".slip-close")) dismiss();
  });

  document.addEventListener("click", (e) => {
    const el = e.target.closest(".book-hit[data-pick]");
    if (el && !el.closest(".clone, .measure")) showBook(books.findIndex((b) => b.id === el.dataset.pick));
  });
  document.addEventListener(
    "error",
    (e) => {
      if (e.target instanceof HTMLImageElement && e.target.closest(".paper-book")) e.target.remove();
    },
    true,
  );
  slip.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.stopPropagation();
    e.preventDefault();
    showBook(openAt + (e.key === "ArrowRight" ? 1 : -1));
  });
  return { spread, mobile };
}
