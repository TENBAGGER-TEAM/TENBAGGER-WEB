"use client";

import { useEffect, useState } from "react";
import styles from "./launch-splash.module.css";

/** A brief brand introduction; the page mounts and loads data underneath it. */
export function LaunchSplash() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Also release the overlay if animations are disabled or interrupted.
    const timeout = window.setTimeout(() => setVisible(false), 1200);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={styles.splash}
      role="status"
      aria-label="텐배거 시작"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setVisible(false);
      }}
    >
      <div className={styles.identity} aria-hidden="true">
        <div className={styles.mark}>T</div>
        <span className={styles.wordmark}>tenbagger</span>
        <span className={styles.tagline}>INVESTING, SIMPLIFIED</span>
        <span className={styles.line} />
      </div>
    </div>
  );
}
