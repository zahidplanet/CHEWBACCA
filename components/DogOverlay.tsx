"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { DogSighting } from "@/lib/cocoSsd";

/**
 * Canvas overlay stacked on the video: rounded caesar box + mono tag.
 * Canvas (not divs) so 5fps updates don't churn React, and video→CSS
 * coordinate scaling lives in one place.
 */
export function DogOverlay({
  videoRef,
  sighting,
  dogName,
}: {
  videoRef: RefObject<HTMLVideoElement>;
  sighting: DogSighting | null;
  dogName: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!sighting) return;

    const caesar = getComputedStyle(document.documentElement)
      .getPropertyValue("--fx-caesar")
      .trim() || "#5B2DBE";

    const [x, y, w, h] = sighting.box;
    ctx.strokeStyle = caesar;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.stroke();

    const label = `${dogName.toUpperCase()} IDENTIFIED · ${(sighting.score * 100).toFixed(0)}%`;
    ctx.font = "500 13px 'IBM Plex Mono', monospace";
    const metrics = ctx.measureText(label);
    const padX = 10;
    const tagH = 26;
    const tagY = Math.max(4, y - tagH - 6);
    ctx.fillStyle = caesar;
    ctx.beginPath();
    ctx.roundRect(x, tagY, metrics.width + padX * 2, tagH, 8);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(label, x + padX, tagY + 17);
  }, [sighting, videoRef, dogName]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      aria-hidden
    />
  );
}
