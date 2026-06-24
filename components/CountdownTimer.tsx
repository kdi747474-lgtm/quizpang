"use client";

import { useEffect, useRef, useState } from "react";

interface CountdownTimerProps {
  totalSeconds: number;
  onTimeout: () => void;
  running: boolean;
}

export default function CountdownTimer({
  totalSeconds,
  onTimeout,
  running,
}: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const calledRef = useRef(false);

  useEffect(() => {
    setRemaining(totalSeconds);
    calledRef.current = false;
  }, [totalSeconds]);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          if (!calledRef.current) {
            calledRef.current = true;
            setTimeout(onTimeout, 500);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, onTimeout]);

  const pct = remaining / totalSeconds;
  const isRed = pct < 0.1;
  const isYellow = pct >= 0.1 && pct < 0.5;
  const color = isRed ? "#EF4444" : isYellow ? "#EAB308" : "#22C55E";

  // SVG circle
  const size = 72;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct);

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        animation: isRed ? "timer-shake 0.4s infinite" : "none",
      }}
    >
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        {/* Progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          style={{
            transition: "stroke-dashoffset 0.9s linear, stroke 0.3s",
            filter: isRed ? `drop-shadow(0 0 6px ${color})` : "none",
          }}
        />
      </svg>
      {/* Number */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
        }}
      >
        <span
          style={{
            fontSize: remaining >= 10 ? "22px" : "26px",
            fontWeight: 900,
            color,
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {remaining}
        </span>
        <span style={{ fontSize: "9px", color: "rgba(255,255,255,0.4)", marginTop: "2px" }}>
          초
        </span>
      </div>

      <style>{`
        @keyframes timer-shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-2px); }
          75% { transform: translateX(2px); }
        }
      `}</style>
    </div>
  );
}
