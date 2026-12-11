
(() => {
  "use strict";

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // FOOTER YEAR
  const year = document.getElementById("year");
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // MOBILE NAVIGATION
  const menuToggle = document.getElementById("menuToggle");
  const nav = document.getElementById("nav");

  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.textContent = isOpen ? "×" : "☰";
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.textContent = "☰";
      });
    });
  }

  // VIDEO SCROLL CONTROLLER
  const scenes = Array.from(
    document.querySelectorAll("[data-scroll-scene]")
  );

  const videoItems = scenes.map((scene) => {
    const video = scene.querySelector("[data-scrub]");
    const progressBar = scene.querySelector("[data-progress]");
    const clock = scene.querySelector("[data-clock]");
    const headings = scene.querySelectorAll(".scene-heading");

    return {
      scene,
      video,
      progressBar,
      clock,
      headings,
      targetTime: 0,
      displayTime: 0,
      lastSeekTime: -1,
      ready: false,
      duration: 0
    };
  });

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      seconds = 0;
    }

    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60);

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remaining).padStart(2, "0")
    );
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  // Wait for video metadata before controlling its timeline.
  videoItems.forEach((item) => {
    const video = item.video;

    if (!video) return;

    video.pause();
    video.removeAttribute("autoplay");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    const markReady = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) {
        return;
      }

      item.duration = video.duration;
      item.ready = true;
      item.targetTime = 0;
      item.displayTime = 0;

      try {
        video.currentTime = 0;
      } catch (error) {
        // The browser may not be ready for seeking yet.
      }
    };

    video.addEventListener("loadedmetadata", markReady);
    video.addEventListener("durationchange", markReady);

    if (video.readyState >= 1) {
      markReady();
    }

    video.addEventListener("error", () => {
      console.warn("Could not load video:", video.currentSrc);
    });
  });

  // Read scroll position and calculate the required video frame.
  function updateSceneTargets() {
    const viewportHeight = window.innerHeight;

    videoItems.forEach((item) => {
      const rect = item.scene.getBoundingClientRect();
      const travel = Math.max(1, item.scene.offsetHeight - viewportHeight);

      const progress = clamp(
        -rect.top / travel,
        0,
        1
      );

      item.targetTime = item.duration * progress;

      if (item.progressBar) {
        item.progressBar.style.width =
          (progress * 100).toFixed(2) + "%";
      }

      if (item.clock) {
        item.clock.textContent = formatTime(item.targetTime);
      }

      // Show the first and second text moments at different points.
      if (item.headings.length >= 2) {
        const first = item.headings[0];
        const second = item.headings[1];

        first.classList.toggle("is-visible", progress < 0.48);
        second.classList.toggle(
          "is-visible",
          progress >= 0.52 && progress < 0.97
        );
      }
    });
  }

  let scrollScheduled = false;

  function requestScrollUpdate() {
    if (scrollScheduled) return;

    scrollScheduled = true;

    requestAnimationFrame(() => {
      updateSceneTargets();
      scrollScheduled = false;
    });
  }

  window.addEventListener("scroll", requestScrollUpdate, {
    passive: true
  });

  window.addEventListener("resize", requestScrollUpdate, {
    passive: true
  });

  // Smoothly approach the desired video time.
  // This avoids assigning currentTime on every scroll event.
  let animationFrame = null;

  function animateVideos() {
    let needsAnotherFrame = false;

    videoItems.forEach((item) => {
      const video = item.video;

      if (!video || !item.ready || !item.duration) {
        return;
      }

      const difference = item.targetTime - item.displayTime;

      if (Math.abs(difference) > 0.025) {
        // A smaller factor gives a gentler visual catch-up.
        const smoothing = reduceMotion ? 0.55 : 0.16;

        item.displayTime += difference * smoothing;
        needsAnotherFrame = true;
      } else {
        item.displayTime = item.targetTime;
      }

      const nextTime = clamp(
        item.displayTime,
        0,
        Math.max(0, item.duration - 0.04)
      );

      // Limit seek requests. Excessive seeking can overload mobile browsers.
      if (
        !video.seeking &&
        Math.abs(nextTime - item.lastSeekTime) > 0.065
      ) {
        try {
          video.currentTime = nextTime;
          item.lastSeekTime = nextTime;
        } catch (error) {
          // Ignore temporary seek errors and retry on the next frame.
        }
      }

      if (Math.abs(item.targetTime - item.displayTime) > 0.025) {
        needsAnotherFrame = true;
      }
    });

    if (needsAnotherFrame) {
      animationFrame = requestAnimationFrame(animateVideos);
    } else {
      animationFrame = null;
    }
  }

  function startVideoAnimation() {
    if (animationFrame !== null) return;
    animationFrame = requestAnimationFrame(animateVideos);
  }

  function handleScroll() {
    requestScrollUpdate();
    startVideoAnimation();
  }

  window.addEventListener("scroll", handleScroll, {
    passive: true
  });

  // Start once the page has loaded.
  window.addEventListener("load", () => {
    updateSceneTargets();
    startVideoAnimation();
  });

  // Also initialise immediately.
  updateSceneTargets();
  startVideoAnimation();

  // Smooth in-page navigation fallback.
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetId = link.getAttribute("href");

      if (!targetId || targetId === "#") return;

      const target = document.querySelector(targetId);
      if (!target) return;

      event.preventDefault();

      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start"
      });
    });
  });

})();
