"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef, useSyncExternalStore, type ReactNode } from "react";

const noop = () => () => {};

/**
 * Fades content up the first time it scrolls into view.
 * Content is visible in the server HTML and stays visible until JavaScript has loaded,
 * so slow scripts never leave the page blank; only off-screen blocks get hidden and revealed.
 */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const state = !hydrated || reduce || inView ? "show" : "hide";

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={false}
      animate={state}
      variants={{
        hide: { opacity: 0, y: 28, transition: { duration: 0 } },
        show: { opacity: 1, y: 0, transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] } },
      }}
    >
      {children}
    </motion.div>
  );
}
