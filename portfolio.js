const menu = document.querySelector(".mobile-menu");
const menuToggle = document.querySelector(".menu-toggle");
const mobileWidth = window.matchMedia("(max-width: 932px)");

menuToggle.addEventListener("click", () => {
  menu.showModal();
  menuToggle.setAttribute("aria-expanded", "true");
});

menu.querySelector(".menu-close").addEventListener("click", () => menu.close());
menu.addEventListener("close", () => {
  menuToggle.setAttribute("aria-expanded", "false");
  if (mobileWidth.matches) menuToggle.focus();
});
mobileWidth.addEventListener("change", ({ matches }) => {
  if (!matches && menu.open) menu.close();
});

const backToTop = document.querySelector(".back-to-top");

function updateScrollState() {
  const scrolled = window.scrollY > 50;
  document.body.classList.toggle("is-scrolled", scrolled);
  backToTop.tabIndex = scrolled ? 0 : -1;
}

updateScrollState();
window.addEventListener("scroll", updateScrollState, { passive: true });

document.querySelectorAll(".video-module video").forEach((video) => {
  const play = document.createElement("button");
  play.type = "button";
  play.className = "video-play";
  play.setAttribute("aria-label", "Video afspelen");
  video.after(play);

  play.addEventListener("click", async () => {
    try {
      await video.play();
    } catch {
      video.focus();
    }
  });
  video.addEventListener("playing", () => {
    if (document.activeElement === play) video.focus();
    play.hidden = true;
  });
});

const suggestions = document.querySelector(".related .cover-grid");

if (suggestions) {
  const cards = Array.from(suggestions.children);
  for (let index = cards.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  suggestions.replaceChildren(...cards.slice(0, 3));
}

const galleries = document.querySelectorAll(".photo-grid");

function measureGalleryRows(photos, width, gap, scale) {
  const rows = [];
  let baseWidth = 0;
  let items = 0;
  for (const photo of photos) {
    if (items && (baseWidth + photo) * scale + gap * items > width) {
      rows.push({ baseWidth, items });
      baseWidth = 0;
      items = 0;
    }
    baseWidth += photo;
    items++;
  }
  rows.push({ baseWidth, items });
  return rows.map(({ baseWidth, items }) => ({
    baseWidth,
    items,
    height: (width - gap * (items - 1)) / baseWidth
  }));
}

const galleryObserver = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) {
    const width = contentRect.width;
    if (width <= 0) continue;
    const gap = Number.parseFloat(getComputedStyle(target).columnGap);
    const photos = Array.from(target.children, (photo) =>
      Number(photo.style.getPropertyValue("--photo-width"))
    );
    const preferredScale = width <= 540 ? 90 / 260
      : width <= 768 ? 0.5
      : width <= 1024 ? 170 / 260
      : width <= 1325 ? 220 / 260 : 1;
    let scale = preferredScale;
    let spacer = 0;
    for (let attempt = 0; attempt < 120; attempt++) {
      const rows = measureGalleryRows(photos, width, gap, scale);
      if (rows.length === 1) break;
      const last = rows.pop();
      const average = rows.reduce((sum, row) => sum + row.height, 0) / rows.length;
      if (last.height <= average * 1.5) break;
      if (attempt === 119) {
        spacer = Math.max(0, (width - last.items * gap) / average - last.baseWidth);
        break;
      }
      const direction = attempt % 2 === 0 ? -1 : 1;
      scale = preferredScale * (1 + direction * (attempt + 1) * 0.005);
    }
    target.style.setProperty("--photo-scale", `${scale}px`);
    target.style.setProperty("--spacer-weight", spacer);
    target.classList.toggle("has-short-row", spacer > 0);
  }
});

galleries.forEach((gallery) => galleryObserver.observe(gallery));

const lightbox = document.querySelector(".lightbox");

if (lightbox) {
  const image = lightbox.querySelector("img");
  const caption = lightbox.querySelector("figcaption");
  const previous = lightbox.querySelector(".lightbox-prev");
  const next = lightbox.querySelector(".lightbox-next");
  let items = [];
  let current = 0;
  let opener = null;

  function showImage(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
    image.src = item.href;
    image.alt = item.querySelector("img").alt || "";
    caption.textContent = item.dataset.caption || "";
    caption.hidden = !caption.textContent;
    previous.hidden = next.hidden = items.length < 2;
  }

  document.querySelectorAll("[data-lightbox]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const gallery = link.closest(".photo-grid");
      items = gallery ? Array.from(gallery.querySelectorAll("[data-lightbox]")) : [link];
      opener = link;
      showImage(items.indexOf(link));
      lightbox.showModal();
    });
  });

  previous.addEventListener("click", () => showImage(current - 1));
  next.addEventListener("click", () => showImage(current + 1));
  lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("keydown", (event) => {
    if (items.length < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    showImage(current + (event.key === "ArrowLeft" ? -1 : 1));
  });
  lightbox.addEventListener("close", () => opener?.focus());
}
