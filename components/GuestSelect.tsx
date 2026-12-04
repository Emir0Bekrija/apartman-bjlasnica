"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Guests picker styled like the rest of the site (a native <select> list can't be styled).
 * Behaves like a listbox: ↑/↓/Home/End move, Enter/Space choose, Esc/Tab close.
 * Posts its value through a hidden input, so the form reads it like a normal field.
 */
export function GuestSelect({
  name,
  label,
  value,
  onChange,
  max,
}: {
  name: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  max: number;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(value);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const options = Array.from({ length: max }, (_, i) => i + 1);

  // close on a click or tap outside
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // keep the highlighted option in view
  useEffect(() => {
    if (open) list.current?.querySelector(`[data-v="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show() {
    setActive(value);
    setOpen(true);
  }
  function choose(v: number) {
    onChange(v);
    setOpen(false);
    button.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    const step: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    if (e.key in step) {
      e.preventDefault();
      setActive((a) => Math.min(max, Math.max(1, a + step[e.key])));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setActive(e.key === "Home" ? 1 : max);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={root} className="relative grid gap-1 text-sm text-stone/70">
      <span id={`${id}-label`}>{label}</span>
      <input type="hidden" name={name} value={value} />
      <button
        ref={button}
        type="button"
        // "select-only combobox" (WAI-ARIA APG): focus stays here, options are announced via aria-activedescendant
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-activedescendant={open ? `${id}-o${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-start text-base text-snow outline-none transition ${
          open ? "border-led bg-white/10" : "border-white/10 bg-white/5 hover:border-white/25 focus:border-led focus:bg-white/10"
        }`}
      >
        <span id={`${id}-value`}>{value}</span>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className={`text-ochre transition ${open ? "rotate-180" : ""}`}>
          <path d="M2.5 5 7 9.5 11.5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-ochre/30 bg-charcoal shadow-soft">
          <div className="cilim-border h-4 opacity-90" aria-hidden />
          <ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-label`}
            className="max-h-60 overflow-y-auto p-1.5 [scrollbar-width:thin]"
          >
            {options.map((v) => {
              const selected = v === value;
              return (
                <li
                  key={v}
                  id={`${id}-o${v}`}
                  data-v={v}
                  role="option"
                  aria-selected={selected}
                  onPointerEnter={() => setActive(v)}
                  onClick={() => choose(v)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-base transition ${
                    selected ? "bg-ochre font-semibold text-night" : v === active ? "bg-ochre/15 text-snow" : "text-stone"
                  }`}
                >
                  {v}
                  {selected && (
                    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                      <path d="M2.5 7.5 5.5 10.5 11.5 3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
