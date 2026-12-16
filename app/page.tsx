"use client";

import { useEffect, useRef, useState } from "react";

const SRC = "/Super-Team-Mica-Hologram.mp4";

type WakeLock = { release: () => Promise<void> };

export default function Page() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.setAttribute("playsinline", "true");
    video.setAttribute("webkit-playsinline", "true");
    const block = (event: TouchEvent) => event.preventDefault();
    document.addEventListener("touchmove", block, { passive: false });
    return () => document.removeEventListener("touchmove", block);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let frame = 0;
    let stopped = false;
    let wake: WakeLock | null = null;

    const draw = () => {
      const side = canvas.width;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, side, side);
      if (video.readyState < 2 || video.videoWidth === 0) return;

      // Phone lies on the pyramid, screen facing down.
      // Mirror each copy, and point its head at the center, so the
      // reflection in the plastic stands upright.
      const slot = side / 2;
      const scale = Math.min(slot / video.videoWidth, slot / video.videoHeight);
      const dw = video.videoWidth * scale;
      const dh = video.videoHeight * scale;
      const spots: Array<[number, number, number]> = [
        [side / 2, side - slot / 2, 0],
        [side / 2, slot / 2, Math.PI],
        [side - slot / 2, side / 2, -Math.PI / 2],
        [slot / 2, side / 2, Math.PI / 2],
      ];

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      for (const [x, y, rotation] of spots) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.scale(-1, 1);
        ctx.drawImage(video, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssSide = Math.min(window.innerWidth, window.innerHeight);
      const bitmap = Math.round(cssSide * dpr);
      canvas.style.width = `${cssSide}px`;
      canvas.style.height = `${cssSide}px`;
      if (canvas.width !== bitmap || canvas.height !== bitmap) {
        canvas.width = bitmap;
        canvas.height = bitmap;
      }
      draw();
    };

    const loop = () => {
      if (stopped) return;
      draw();
      frame = requestAnimationFrame(loop);
    };

    const keepAwake = () => {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<WakeLock> };
      };
      nav.wakeLock
        ?.request("screen")
        .then((lock) => {
          if (stopped) lock.release().catch(() => {});
          else wake = lock;
        })
        .catch(() => {});
    };

    const onVis = () => {
      if (document.hidden) {
        video.pause();
        return;
      }
      video.play().catch(() => {});
      keepAwake();
      resize();
    };

    const replay = () => {
      video.currentTime = 0;
      video.play().catch(() => {});
    };

    resize();
    loop();
    keepAwake();
    window.addEventListener("resize", resize);
    document.addEventListener("fullscreenchange", resize);
    window.visualViewport?.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    video.addEventListener("ended", replay);
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("fullscreenchange", resize);
      window.visualViewport?.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
      video.removeEventListener("ended", replay);
      wake?.release().catch(() => {});
    };
  }, [playing]);

  async function play() {
    const video = videoRef.current;
    if (!video) return;
    setError(null);
    setPlaying(true);
    try {
      await video.play();
    } catch {
      setPlaying(false);
      setError("Chưa phát được. Bấm Play lần nữa.");
      return;
    }

    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => void;
    };
    try {
      if (root.requestFullscreen) await root.requestFullscreen();
      else root.webkitRequestFullscreen?.();
    } catch {
      // Page still plays if the browser refuses fullscreen.
    }
  }

  return (
    <main className="stage">
      <video
        ref={videoRef}
        className="source"
        src={SRC}
        playsInline
        loop
        preload="auto"
        onError={() => setError("Không tải được video.")}
      />
      <canvas ref={canvasRef} />
      {!playing && (
        <div className="gate">
          <button type="button" onClick={play}>
            <span className="icon" aria-hidden />
            Play
          </button>
          <p>Tăng sáng hết cỡ, bấm Play, rồi úp điện thoại lên hộp hologram.</p>
          {error ? <p className="error">{error}</p> : null}
        </div>
      )}
    </main>
  );
}
