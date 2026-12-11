
(() => {
  "use strict";

  const scenes = document.querySelectorAll("[data-scroll-scene]");

  const clamp = (value, min, max) => {
    return Math.min(Math.max(value, min), max);
  };

  const VIDEO_PROGRESS_END = 0.80;
  const SMOOTHING = 0.48;
  const SEEK_THRESHOLD = 0.035;

  const sceneControllers = [];

  scenes.forEach((scene) => {
    const video = scene.querySelector("video");
    const copyOne = scene.querySelector('[data-scene-copy="one"]');
    const copyTwo = scene.querySelector('[data-scene-copy="two"]');
    const progressBar = scene.querySelector(".progress-track span");
    const progressText = scene.querySelector("#sceneProgressText");

    if (!video) return;

    const controller = {
      scene,
      video,
      copyOne,
      copyTwo,
      progressBar,
      progressText,
      duration: 0,
      targetTime: 0,
      currentTarget: 0,
      isSeeking: false,
      ready: false
    };

    sceneControllers.push(controller);

    video.addEventListener("loadedmetadata", () => {
      controller.duration = Number.isFinite(video.duration) ? video.duration : 0;
      controller.ready = controller.duration > 0;

      if (controller.ready) {
        video.currentTime = 0;
        updateScene(controller);
      }
    });

    video.addEventListener("seeked", () => {
      controller.isSeeking = false;
      controller.currentTarget = video.currentTime;
    });

    video.addEventListener("error", () => {
      console.warn("Video could not be loaded:", video.currentSrc);
    });
  });


  function getSceneProgress(scene) {
    const rect = scene.getBoundingClientRect();
    const travel = scene.offsetHeight - window.innerHeight;

    if (travel <= 0) return 1;

    return clamp(-rect.top / travel, 0, 1);
  }


  function updateScene(controller) {
    const rawProgress = getSceneProgress(controller.scene);

    // Video completes in first 80% of the scroll distance.
    // Remaining 20% holds the final video frame.
    const videoProgress = clamp(rawProgress / VIDEO_PROGRESS_END, 0, 1);

    controller.targetTime = controller.duration * videoProgress;

    if (controller.progressBar) {
      controller.progressBar.style.width = `${rawProgress * 100}%`;
    }

    if (controller.progressText) {
      controller.progressText.textContent = `${Math.round(rawProgress * 100)}%`;
    }

    if (controller.copyOne && controller.copyTwo) {
      if (videoProgress < 0.5) {
        controller.copyOne.classList.add("active");
        controller.copyTwo.classList.remove("active");
      } else {
        controller.copyOne.classList.remove("active");
        controller.copyTwo.classList.add("active");
      }
    }
  }


  function updateAllScenes() {
    sceneControllers.forEach((controller) => {
      updateScene(controller);
    });
  }


  function animateVideos() {
    sceneControllers.forEach((controller) => {
      const video = controller.video;

      if (!controller.ready || controller.isSeeking) return;

      const difference = controller.targetTime - video.currentTime;

      if (Math.abs(difference) > SEEK_THRESHOLD) {
        const nextTime = video.currentTime + difference * SMOOTHING;

        controller.isSeeking = true;

        try {
          video.currentTime = clamp(nextTime, 0, controller.duration);
        } catch (error) {
          controller.isSeeking = false;
        }
      }
    });

    requestAnimationFrame(animateVideos);
  }


  let scrollTicking = false;

  function onScrollOrResize() {
    if (scrollTicking) return;

    scrollTicking = true;

    requestAnimationFrame(() => {
      updateAllScenes();
      scrollTicking = false;
    });
  }


  window.addEventListener("scroll", onScrollOrResize, { passive: true });
  window.addEventListener("resize", onScrollOrResize);

  window.addEventListener("load", () => {
    updateAllScenes();
  });

  updateAllScenes();
  requestAnimationFrame(animateVideos);

})();
