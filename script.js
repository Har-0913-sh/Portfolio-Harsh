  (function () {
    "use strict";

    /* ---------- mobile nav ---------- */
    var toggle = document.getElementById("navToggle");
    var nav = document.getElementById("navLinks");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      });
      nav.addEventListener("click", function (event) {
        if (event.target.closest("a")) {
          nav.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Open menu");
        }
      });
    }

    /* ---------- header shadow ---------- */
    var topbar = document.getElementById("topbar");
    var onScroll = function () {
      if (topbar) topbar.classList.toggle("scrolled", window.scrollY > 12);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* ---------- scroll reveal ---------- */
    var revealItems = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      revealItems.forEach(function (item) { revealObserver.observe(item); });
    } else {
      revealItems.forEach(function (item) { item.classList.add("in"); });
    }

    /* ---------- 3D card drag & hover parallax ---------- */
    var scene = document.getElementById("scene");
    var stage = document.querySelector(".stage");
    var dragging = false;
    var startX = 0, startY = 0;
    var baseRotX = -11, baseRotY = -18;
    var startRotX = baseRotX, startRotY = baseRotY;
    var tiltX = 0, tiltY = 0;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function applyTransform() {
      if (!scene) return;
      var rx = baseRotX + tiltX;
      var ry = baseRotY + tiltY;
      scene.style.transform = "rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
    }

    if (scene && stage && !reduceMotion) {
      scene.addEventListener("pointerdown", function (event) {
        dragging = true;
        startX = event.clientX;
        startY = event.clientY;
        startRotX = baseRotX;
        startRotY = baseRotY;
        tiltX = 0;
        tiltY = 0;
        scene.classList.add("is-grabbing");
        stage.style.cursor = "grabbing";
        if (scene.setPointerCapture) scene.setPointerCapture(event.pointerId);
      });

      scene.addEventListener("pointermove", function (event) {
        if (!dragging) return;
        var dx = event.clientX - startX;
        var dy = event.clientY - startY;
        baseRotY = startRotY + dx * 0.45;
        baseRotX = startRotX - dy * 0.25;
        baseRotX = Math.max(-45, Math.min(45, baseRotX));
        applyTransform();
      });

      function endDrag(event) {
        if (!dragging) return;
        dragging = false;
        scene.classList.remove("is-grabbing");
        stage.style.cursor = "grab";
        if (scene.releasePointerCapture && event && event.pointerId != null) {
          try { scene.releasePointerCapture(event.pointerId); } catch (e) {}
        }
      }
      scene.addEventListener("pointerup", endDrag);
      scene.addEventListener("pointercancel", endDrag);

      stage.addEventListener("pointermove", function (event) {
        if (dragging) return;
        var rect = stage.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width - 0.5;
        var py = (event.clientY - rect.top) / rect.height - 0.5;
        tiltY = px * 14;
        tiltX = -py * 8;
        applyTransform();
      });
      stage.addEventListener("pointerleave", function () {
        if (dragging) return;
        tiltX = 0;
        tiltY = 0;
        applyTransform();
      });

      stage.style.cursor = "grab";
    }
  })();