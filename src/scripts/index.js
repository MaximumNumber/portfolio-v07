function animation() {
  if (typeof AOS !== "undefined") {
    AOS.init({
      duration: 700,
      once: true,
    });
  }
}

animation();

/* ── Page Transitions ─────────────────────────────────────────────────────── */

(function pageTransitions() {
  function getPageName(rawPath) {
    return (rawPath || "")
      .split("?")[0]
      .replace(/\.html$/, "")
      .split("/")
      .pop() || "index";
  }

  /* Exit — intercept internal, cross-page link clicks */
  document.addEventListener(
    "click",
    function (e) {
      var a = e.target.closest("a[href]");
      if (!a) return;

      var href = a.getAttribute("href") || "";

      /* Skip: new-tab, external origins, mailto/tel/data/js schemes */
      if (
        a.target === "_blank" ||
        /^(?:https?:|\/\/|mailto:|tel:|data:|javascript:)/i.test(href) ||
        href === ""
      ) return;

      /* Skip: pure hash fragment links (e.g. #contact) */
      if (href.startsWith("#")) return;

      /* Skip: same-page navigation (e.g. projects.html#top-projects while on /projects) */
      var curPage  = getPageName(window.location.pathname);
      var linkPage = getPageName(href.split("#")[0]);
      if (!linkPage || linkPage === curPage) return;

      /* Trigger exit fade, then navigate */
      e.preventDefault();
      document.body.style.opacity = "0";
      var dest = href;
      setTimeout(function () {
        window.location.href = dest;
      }, 310);
    },
    true /* capture phase — runs before any bubble listeners */
  );

  /* bfcache — restore visibility when user hits back/forward */
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      document.body.style.opacity = "";
      document.body.classList.add("page-loaded");
    }
  });

  /* Entry — per-page reveal strategy, keyed on <body id="..."> */
  var bodyId = document.body.id;

  if (bodyId === "top-post") {
    /*
     * Blog post: the blog-post-container innerHTML is set synchronously
     * by utils.js (skeleton), but the browser has not yet painted it.
     * Wait one animation frame so the skeleton is visible before fading in.
     */
    requestAnimationFrame(function () {
      document.body.classList.add("page-loaded");
    });
  } else {
    /*
     * Home  (no body id)  — hero text + avatar are static HTML, visible immediately.
     * Projects             — headings are static; async cards start with skeletons.
     * Publications / Blog  — headings are static; async list starts with skeletons.
     * Reveal synchronously: the content is already rendered in the HTML, no need to wait.
     */
    document.body.classList.add("page-loaded");
  }
}());

(function cleanUrl() {
  if (!history || !history.replaceState) return;

  try {
    var url = new URL(window.location.href);

    if (url.pathname.endsWith(".html")) {
      url.pathname = url.pathname.replace(/\.html$/, "");
    }

    if (url.searchParams.has("post")) {
      var postVal = url.searchParams.get("post") || "";
      if (postVal.endsWith(".md")) {
        url.searchParams.set("post", postVal.replace(/\.md$/, ""));
      }
    }

    var newUrl =
      url.pathname +
      (url.search ? "?" + url.searchParams.toString() : "") +
      url.hash;
    history.replaceState(null, "", newUrl);
  } catch (err) {
    console.warn("cleanUrl error", err);
  }
})();

(function setActiveNav() {
  var rawPage = window.location.pathname.split("/").pop() || "";
  var page = rawPage || "index";
  if (page.endsWith(".html")) {
    page = page.slice(0, -5);
  }

  if (page === "index" || page === "") {
    var contactLink = document.querySelector('.nav-link[href="#contact"]');

    document.querySelectorAll(".nav-link").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (href === "#contact") return;
      link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(function (l) {
          l.classList.remove("nav-active");
        });
        link.classList.add("nav-active");
      });
    });

    var contactSection = document.getElementById("contact");
    if (contactSection && contactLink) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            document.querySelectorAll(".nav-link").forEach(function (l) {
              l.classList.remove("nav-active");
            });
            contactLink.classList.add("nav-active");
          } else {
            contactLink.classList.remove("nav-active");
          }
        });
      }, { threshold: 0.15 });
      observer.observe(contactSection);
    }
  } else {
    document.querySelectorAll(".nav-link").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (href.startsWith("#")) return;
      var linkFile =
        href.split("#")[0].split("/").pop().replace(".html", "") || "index";
      var isOnBlogPost = page === "blog-post" && linkFile === "blogs";
      if (page === linkFile || isOnBlogPost) {
        link.classList.add("nav-active");
      }
    });
  }
})();

const hamburger = document.querySelector(".hamburger");
const links = document.querySelector(".links");

hamburger.addEventListener("click", mobileMenu);

hamburger.addEventListener("keydown", function (e) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    mobileMenu();
  }
});

function mobileMenu() {
  hamburger.classList.toggle("active");
  links.classList.toggle("active");
  hamburger.setAttribute("aria-expanded", hamburger.classList.contains("active") ? "true" : "false");
}

const navLink = document.querySelectorAll(".nav-link");

navLink.forEach((n) => n.addEventListener("click", closeMenu));

function closeMenu() {
  hamburger.classList.remove("active");
  links.classList.remove("active");
  hamburger.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", function (e) {
  if (!hamburger || !links) return;
  if (
    links.classList.contains("active") &&
    !hamburger.contains(e.target) &&
    !links.contains(e.target)
  ) {
    closeMenu();
  }
});

const arrowBac = document.querySelector(".arrow-bac");

if (arrowBac) {
  arrowBac.addEventListener("click", function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

const nav = document.getElementById("nav");

let prevScroll = window.pageYOffset;
window.onscroll = function () {
  let currentScroll = window.pageYOffset;

  if (currentScroll === 0 || prevScroll > currentScroll) {
    nav.style.top = "0";
  } else {
    nav.style.top = "-90px";
  }
  prevScroll = currentScroll;

  if (arrowBac) {
    if (currentScroll > 300) {
      arrowBac.classList.add("visible");
    } else {
      arrowBac.classList.remove("visible");
    }
  }
};

/* ── Reading progress bar ─────────────────────────────── */

(function readProgress() {
  var bar = document.getElementById('read-progress');
  if (!bar) return;
  function update() {
    var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    var docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    var pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    bar.style.width = pct + '%';
    bar.setAttribute('aria-valuenow', Math.round(pct));
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
}());


/* ── Typewriter effect for hero greeting + name ─────── */

(function typewriterHero() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var greetEl = document.getElementById('greeting-text');
  var nameEl  = document.querySelector('.my-name');
  if (!greetEl || !nameEl) return;

  var greetText = greetEl.textContent.trim();
  var nameText  = nameEl.textContent.trim();

  /* Reserve the exact height of .my-name before clearing so the layout
     does not jump when the large text has not yet been typed in.       */
  var reservedHeight = nameEl.offsetHeight;
  nameEl.style.minHeight = reservedHeight + 'px';

  /* Clear both elements */
  greetEl.textContent = '';
  nameEl.textContent  = '';

  /* ── Greeting cursor ── */
  var greetCursor = document.createElement('span');
  greetCursor.className = 'typewriter-cursor';
  greetCursor.setAttribute('aria-hidden', 'true');
  greetEl.appendChild(greetCursor);

  var i     = 0;
  var delay = 820;
  var speed = 48;

  setTimeout(function () {
    var greetInterval = setInterval(function () {
      if (i < greetText.length) {
        greetCursor.before(document.createTextNode(greetText[i]));
        i++;
      } else {
        clearInterval(greetInterval);

        /* ── Fade out greeting cursor, then start typing name ── */
        greetCursor.style.animation = 'tw-cursor-out 0.4s ease forwards';
        setTimeout(function () {
          if (greetCursor.parentElement) greetCursor.parentElement.removeChild(greetCursor);

          var nameCursor = document.createElement('span');
          nameCursor.className = 'typewriter-cursor typewriter-cursor--name';
          nameCursor.setAttribute('aria-hidden', 'true');
          nameEl.appendChild(nameCursor);

          var j         = 0;
          var nameSpeed = 55;

          var nameInterval = setInterval(function () {
            if (j < nameText.length) {
              nameCursor.before(document.createTextNode(nameText[j]));
              j++;
              /* Drop the reserved min-height as soon as the first character
                 appears — the real content now provides the height.        */
              if (j === 1) nameEl.style.minHeight = '';
            } else {
              clearInterval(nameInterval);
              nameEl.style.minHeight = '';

              /* Fade name cursor out after a pause */
              setTimeout(function () {
                nameCursor.style.animation = 'tw-cursor-out 0.5s ease forwards';
                setTimeout(function () {
                  if (nameCursor.parentElement) nameCursor.parentElement.removeChild(nameCursor);
                }, 500);
              }, 2200);
            }
          }, nameSpeed);
        }, 450);
      }
    }, speed);
  }, delay);
}());


var copyEmail = document.querySelector(".copy-email");
if (copyEmail) {
  copyEmail.addEventListener("click", function () {
    navigator.clipboard.writeText("mohammed.khalil.mah@gmail.com").then(function () {
      var tip = document.createElement("span");
      tip.className = "copy-email-tip";
      tip.textContent = "Copied!";
      copyEmail.appendChild(tip);
      setTimeout(function () {
        tip.style.opacity = "0";
        setTimeout(function () {
          if (tip.parentElement) tip.parentElement.removeChild(tip);
        }, 400);
      }, 1200);
    });
  });
}


/* ══════════════════════════════════════════════════════════
   ELAINA STAR CANVAS — background twinkling stars only
   ══════════════════════════════════════════════════════════ */

(function elainaStars() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.createElement('canvas');
  canvas.id = 'elaina-stars';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  var ctx = canvas.getContext('2d');
  var stars = [];
  var W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function initStars() {
    stars = [];
    var count = Math.max(150, Math.floor((W * H) / 2800));
    for (var i = 0; i < count; i++) {
      stars.push({
        x:    Math.random() * W,
        y:    Math.random() * H,
        r:    Math.random() * 1.4 + 0.2,
        a:    Math.random(),
        da:   (Math.random() * 0.005 + 0.001) * (Math.random() < 0.5 ? 1 : -1),
        gold: Math.random() < 0.12
      });
    }
  }

  function draw() {
    try {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.a += s.da;
        if (s.a <= 0 || s.a >= 1) s.da *= -1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.gold
          ? 'rgba(212,180,106,' + s.a.toFixed(2) + ')'
          : 'rgba(216,212,232,' + s.a.toFixed(2) + ')';
        ctx.fill();
      }
    } catch (e) {}
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', function () { resize(); initStars(); });
  resize();
  initStars();
  requestAnimationFrame(draw);
}());


/* ══════════════════════════════════════════════════════════
   CSS SHOOTING STARS — runs on the browser compositor
   thread via animation: infinite. Cannot be paused, killed,
   or throttled by rAF or iframe focus loss.
   JS only repositions each element between cycles via the
   animationiteration event (perfectly reliable DOM event).
   ══════════════════════════════════════════════════════════ */

(function cssMeteors() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var METEOR_COUNT = 7;

  function randomize(el) {
    var r    = Math.random();
    var size = r < 0.45 ? 0 : r < 0.78 ? 1 : 2; /* 0=small 1=med 2=large */

    var width  = size === 0 ?  55 + Math.random() * 35
               : size === 2 ? 165 + Math.random() * 85
               :               95 + Math.random() * 55;

    var height = size === 0 ? 1.5 : size === 2 ? 3 : 2;

    var dist   = size === 0 ? 180 + Math.random() * 100
               : size === 2 ? 430 + Math.random() * 160
               :               280 + Math.random() * 130;

    var rot    = 20 + Math.random() * 20;

    var zone   = Math.floor(Math.random() * 3);
    var xPct   = zone === 0 ?        Math.random() * 35
               : zone === 1 ? 22 +   Math.random() * 43
               :               50 +   Math.random() * 42;
    var yPct   = Math.random() * 45;

    el.style.width  = width  + 'px';
    el.style.height = height + 'px';
    el.style.left   = xPct   + 'vw';
    el.style.top    = yPct   + 'vh';
    el.style.setProperty('--rot',  rot  + 'deg');
    el.style.setProperty('--dist', dist + 'px');
  }

  for (var i = 0; i < METEOR_COUNT; i++) {
    (function () {
      var el = document.createElement('div');
      el.className = 'meteor';

      /* Fixed cycle duration per element: 5–9 s total.
         The @keyframes keeps the meteor visible for the first
         25 % of that duration, invisible for the rest (gap). */
      var dur = 5 + Math.random() * 4;
      el.style.animationDuration = dur.toFixed(2) + 's';

      /* Negative delay starts elements already mid-cycle so
         meteors appear immediately on load, staggered.        */
      el.style.animationDelay = -(Math.random() * dur * 0.85).toFixed(2) + 's';

      randomize(el);

      /* CSS custom properties in @keyframes are re-read at the
         start of every new iteration — this is how we get a new
         random position/size each time without touching the
         animation-duration (which would restart the cycle).    */
      el.addEventListener('animationiteration', function () {
        randomize(el);
      });

      document.body.appendChild(el);
    }());
  }
}());


/* ══════════════════════════════════════════════════════════
   ELAINA SPARKLES — floating ✦ particles
   ══════════════════════════════════════════════════════════ */

(function elainaSparkles() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var symbols = ['✦', '✧', '⋆', '✩', '✪', '☽'];
  var count = 8;

  for (var i = 0; i < count; i++) {
    (function(idx) {
      var el = document.createElement('span');
      el.className = 'elaina-sparkle';
      el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      el.style.left  = (Math.random() * 95 + 2) + 'vw';
      el.style.top   = (Math.random() * 85 + 5) + 'vh';
      el.style.fontSize = (Math.random() * 10 + 8) + 'px';
      el.style.animationDelay    = (Math.random() * 8) + 's';
      el.style.animationDuration = (Math.random() * 6 + 5) + 's';
      el.style.opacity = '0';
      el.style.color = Math.random() < 0.5 ? '#d4b46a' : '#c4a8e8';
      document.body.appendChild(el);
    })(i);
  }
}());
