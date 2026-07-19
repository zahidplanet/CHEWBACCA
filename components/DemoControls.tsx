"use client";

import { FlaskConical } from "lucide-react";
import type { SoundType } from "@/lib/types";

const DEMO_SOUNDS: { soundType: SoundType; label: string }[] = [
  { soundType: "howl", label: "Simulate Howl" },
  { soundType: "bark", label: "Simulate Bark" },
  { soundType: "whine", label: "Simulate Whine" },
];

/** Visible only in demo mode: fire fake detections through the real pipeline. */
export function DemoControls({
  onSimulate,
}: {
  onSimulate: (soundType: SoundType) => void;
}) {
  return (
    <div className="glass-card flex flex-col gap-3 p-4" data-testid="demo-controls">
      <div className="flex items-center gap-2">
        <FlaskConical className="h-3.5 w-3.5 text-fx-cobalt" />
        <span className="fx-label !text-fx-cobalt">Demo mode</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {DEMO_SOUNDS.map((d) => (
          <button
            key={d.soundType}
            onClick={() => onSimulate(d.soundType)}
            className="btn-secondary flex-1 !px-3 text-nowrap"
            data-testid={`simulate-${d.soundType}`}
          >
            {d.label}
          </button>
        ))}
      </div>
    </div>
  );
}
