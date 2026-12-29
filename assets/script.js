const toggle = document.getElementById("langToggle");
const textNodes = document.querySelectorAll("[data-en]");
const languageContentNodes = document.querySelectorAll("[data-lang-content]");
let current = "en";
const navLinks = document.querySelectorAll(".masthead__nav a");
const pubFilterButtons = document.querySelectorAll(".pub-filter-btn");
const pubYearGroups = document.querySelectorAll(".pub-year");
const pubFilterEmpty = document.querySelector(".pub-filter-empty");

function applyLanguage(lang) {
  current = lang;
  document.documentElement.lang = lang === "en" ? "en" : "zh";
  textNodes.forEach((node) => {
    const value = node.getAttribute(lang === "en" ? "data-en" : "data-zh");
    if (value) {
      if (node.getAttribute("data-rich") === "research-chat") {
        node.innerHTML = renderResearchNote(lang);
      } else {
        node.textContent = value;
      }
    }
  });
  languageContentNodes.forEach((node) => {
    node.hidden = node.getAttribute("data-lang-content") !== lang;
  });
}

function renderResearchNote(lang) {
  if (lang === "zh") {
    return '我的团队目前专注于大语言模型的 <span class="keyword-highlight">recursive self-improvement</span> 与 <span class="keyword-highlight">automated research</span>，关注 AI 如何学会做更好的研究。如果你也在思考类似的问题，欢迎发邮件约个 coffee chat，线下聊聊。';
  }
  return 'My team works on <span class="keyword-highlight">recursive self-improvement</span> and <span class="keyword-highlight">automated research</span> for large language models — how AI systems can learn to do better research. If you are thinking about similar questions, I\'d be glad to chat over coffee; just drop me an email.';
}

function highlightSection(targetId) {
  if (!targetId || !targetId.startsWith("#")) return;
  const section = document.querySelector(targetId);
  if (!section) return;
  section.classList.remove("section-highlight");
  // Force reflow to restart animation
  void section.offsetWidth;
  section.classList.add("section-highlight");
  window.clearTimeout(section.__highlightTimer);
  section.__highlightTimer = window.setTimeout(() => {
    section.classList.remove("section-highlight");
  }, 1200);
}

function setPublicationFilter(keyword) {
  const selectedKeyword = keyword || "all";
  let totalMatches = 0;

  pubFilterButtons.forEach((button) => {
    const isActive = button.dataset.keyword === selectedKeyword;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  pubYearGroups.forEach((group) => {
    const publications = Array.from(group.querySelectorAll(".pub"));
    let groupMatches = 0;

    publications.forEach((publication) => {
      const keywords = (publication.dataset.keywords || "").split("|");
      const isMatch = selectedKeyword === "all" || keywords.includes(selectedKeyword);
      publication.hidden = !isMatch;
      if (isMatch) {
        groupMatches += 1;
      }
    });

    totalMatches += groupMatches;
    group.hidden = groupMatches === 0;
    if (selectedKeyword === "all") {
      group.open = group.dataset.initialOpen === "true";
    } else if (groupMatches > 0) {
      group.open = true;
    }
  });

  if (pubFilterEmpty) {
    pubFilterEmpty.hidden = totalMatches > 0;
  }
}

if (toggle) {
  toggle.addEventListener("click", () => {
    applyLanguage(current === "en" ? "zh" : "en");
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    const targetId = link.getAttribute("href");
    highlightSection(targetId);
  });
});

pubYearGroups.forEach((group) => {
  group.dataset.initialOpen = group.open ? "true" : "false";
});

pubFilterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setPublicationFilter(button.dataset.keyword);
  });
});

window.addEventListener("hashchange", () => {
  highlightSection(window.location.hash);
});

function setupResearchCarousel(root) {
  const track = root.querySelector(".research-carousel__slides");
  const slides = Array.from(root.querySelectorAll(".research-carousel__slide"));
  const dots = Array.from(root.querySelectorAll(".research-carousel__dot"));
  const controls = root.querySelector(".research-carousel__controls");
  const playButton = root.querySelector('[data-carousel="toggle"]');
  if (!track || !controls || slides.length < 2) return;

  const intervalMs = 10000;
  let index = 0;
  let timer = null;
  // Narrow screens fit each paper's height, so rotating there would shift the page.
  let playing = !window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 900px)").matches;
  let hovered = false;
  let focused = false;

  function show(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("is-active", i === index));
    dots.forEach((dot, i) => dot.setAttribute("aria-current", String(i === index)));
  }

  function schedule() {
    window.clearInterval(timer);
    timer = null;
    if (playing && !hovered && !focused) {
      timer = window.setInterval(() => show(index + 1), intervalMs);
    }
    track.setAttribute("aria-live", playing ? "off" : "polite");
    playButton.classList.toggle("is-paused", !playing);
    playButton.setAttribute("aria-label", playing ? "Pause rotation" : "Start rotation");
  }

  // Once the reader picks a paper, stop rotating so it stays put.
  function choose(next) {
    playing = false;
    schedule();
    show(next);
  }

  root.querySelector('[data-carousel="prev"]').addEventListener("click", () => choose(index - 1));
  root.querySelector('[data-carousel="next"]').addEventListener("click", () => choose(index + 1));
  dots.forEach((dot, i) => dot.addEventListener("click", () => choose(i)));
  playButton.addEventListener("click", () => {
    playing = !playing;
    schedule();
  });

  root.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    hovered = true;
    schedule();
  });
  root.addEventListener("pointerleave", () => {
    hovered = false;
    schedule();
  });
  track.addEventListener("focusin", () => {
    focused = true;
    schedule();
  });
  track.addEventListener("focusout", () => {
    focused = false;
    schedule();
  });

  let touchX = 0;
  let touchY = 0;
  track.addEventListener("touchstart", (event) => {
    touchX = event.changedTouches[0].clientX;
    touchY = event.changedTouches[0].clientY;
  }, { passive: true });
  track.addEventListener("touchend", (event) => {
    const dx = event.changedTouches[0].clientX - touchX;
    const dy = event.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 2 * Math.abs(dy)) {
      choose(index + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  track.classList.add("is-ready");
  controls.hidden = false;
  show(0);
  schedule();
}

const researchCarousel = document.getElementById("rsi-research");
if (researchCarousel) {
  setupResearchCarousel(researchCarousel);
}

applyLanguage("en");
setPublicationFilter("all");
