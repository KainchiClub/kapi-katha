(() => {

  const films = [
    ...document.querySelectorAll("[data-scroll-video]")
  ];

  // Keep values within a fixed range
  const clamp = (value, min, max) => {
    return Math.min(max, Math.max(min, value));
  };

  // Control video frames using page scroll position
  function updateFilms() {

    const viewportH = window.innerHeight || 1;

    films.forEach((section) => {

      const video = section.querySelector("[data-scrub]");

      if (
        !video ||
        !Number.isFinite(video.duration) ||
        video.duration <= 0
      ) {
        return;
      }

      const rect = section.getBoundingClientRect();

      const travel = Math.max(
        1,
        section.offsetHeight - viewportH
      );

      const progress = clamp(
        -rect.top / travel,
        0,
        1
      );

      const targetTime = progress * video.duration;

      // Seek only when there is a meaningful difference
      if (Math.abs(video.currentTime - targetTime) > 0.035) {

        try {
          video.currentTime = targetTime;
        } catch (error) {
          // Browser may not be ready to seek yet
        }

      }

      // Update progress bar
      const bar = section.querySelector("[data-progress]");

      if (bar) {
        bar.style.width = `${progress * 100}%`;
      }

      // Update video timer
      const timer = section.querySelector("[data-time]");

      if (timer) {

        const seconds = Math.floor(targetTime);

        timer.textContent =
          `00:${String(seconds).padStart(2, "0")}`;

      }

      // Change text according to scroll progress
      const leftCopy =
        section.querySelector(".film-copy-left");

      const rightCopy =
        section.querySelector(".film-copy-right");

      if (leftCopy) {

        leftCopy.style.opacity =
          progress < 0.48
            ? String(clamp(progress * 4.5, 0, 1))
            : "0";

      }

      if (rightCopy) {

        rightCopy.style.opacity =
          progress > 0.48
            ? String(clamp((progress - 0.48) * 4.5, 0, 1))
            : "0";

      }

    });

  }

  // Avoid running too many updates during scrolling
  let ticking = false;

  function requestUpdate() {

    if (ticking) return;

    ticking = true;

    requestAnimationFrame(() => {

      updateFilms();

      ticking = false;

    });

  }

  // Wait until video metadata is available
  films.forEach((section) => {

    const video = section.querySelector("video");

    if (video) {

      video.addEventListener(
        "loadedmetadata",
        requestUpdate
      );

      video.addEventListener(
        "loadeddata",
        requestUpdate
      );

    }

  });

  // Listen for scrolling and screen resizing
  window.addEventListener(
    "scroll",
    requestUpdate,
    { passive: true }
  );

  window.addEventListener(
    "resize",
    requestUpdate
  );

  window.addEventListener(
    "load",
    requestUpdate
  );

  requestUpdate();

  // Mobile navigation
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".desktop-nav");

  if (toggle && nav) {

    toggle.addEventListener("click", () => {

      const open = nav.classList.toggle("open");

      toggle.setAttribute(
        "aria-expanded",
        String(open)
      );

      toggle.setAttribute(
        "aria-label",
        open ? "Close navigation" : "Open navigation"
      );

    });

    nav.querySelectorAll("a").forEach((link) => {

      link.addEventListener("click", () => {

        nav.classList.remove("open");

        toggle.setAttribute(
          "aria-expanded",
          "false"
        );

      });

    });

  }

  // Automatic copyright year
  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

})();
