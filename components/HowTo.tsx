'use client';

import { useState } from 'react';

type Props = { flat: boolean; reverse: boolean; onReverse: (v: boolean) => void };

const COMMON: [string, string][] = [
  ['Click a title', 'Its connections come forward and everything else dims. Left side: what leads to it. Right side: where it leads.'],
  ['Click a connected title', 'Follow the thread: that one becomes the center.'],
  ['Release', 'Click the same title again, click empty space, or press Esc.'],
  ['Drag a title', 'Pull it somewhere clear; its connections follow.'],
];
const IN_3D: [string, string][] = [
  ['Drag empty space', 'Spin the universe.'],
  ['Scroll, or pinch', 'Zoom in and out.'],
  ['Right-drag, or Ctrl / ⌘ + drag', 'Slide the view.'],
  ['Alt / Option + drag', 'Zoom by dragging up or down.'],
];
const IN_2D: [string, string][] = [
  ['Drag empty space', 'Slide the view.'],
  ['Scroll, or pinch', 'Zoom in and out.'],
];

export default function HowTo({ flat, reverse, onReverse }: Props) {
  // Open on a first visit so newcomers see what the map does.
  const [open, setOpen] = useState(() => !localStorage.getItem('howto-seen'));
  const toggle = () => { localStorage.setItem('howto-seen', '1'); setOpen(!open); };

  return (
    <div>
      <button onClick={toggle} aria-expanded={open} className="flex w-full justify-between rounded-md border border-white/15 px-2 py-1 hover:bg-white/10">
        How to explore <span>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="mt-1 space-y-2 rounded-md border border-white/15 bg-slate-900 p-2 text-xs">
          <p className="text-slate-300">Every card is a film or series. The colored lines show how they connect.</p>
          <dl className="space-y-1">
            {[...COMMON, ...(flat ? IN_2D : IN_3D)].map(([action, result]) => (
              <div key={action}>
                <dt className="font-semibold text-red-300">{action}</dt>
                <dd className="text-slate-300">{result}</dd>
              </div>
            ))}
          </dl>
          {!flat && (
            <label className="flex cursor-pointer items-center gap-2 border-t border-white/10 pt-2">
              <input type="checkbox" checked={reverse} onChange={() => onReverse(!reverse)} className="accent-red-600" />
              Reverse drag and scroll direction
            </label>
          )}
        </div>
      )}
    </div>
  );
}
