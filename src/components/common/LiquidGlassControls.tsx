import React, { useState } from "react";
import { motion } from "framer-motion";

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  count?: number;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export const LIQUID_LENS_CLASS =
  "liquid-refract absolute inset-0 rounded-full bg-gradient-to-b from-white/[0.24] via-white/[0.13] to-white/[0.07] border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_6px_16px_-4px_rgba(0,0,0,0.65)] pointer-events-none";

interface LiquidSegmentedControlProps<T extends string | number> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Interactive segmented toggle group with a spring-animated liquid glass lens pill.
 */
export function LiquidSegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  layoutId,
  size = "sm",
  className = "",
}: LiquidSegmentedControlProps<T>) {
  const padClass =
    size === "sm"
      ? "px-3 py-1.5 text-xs sm:text-sm"
      : "px-4 py-2 text-xs sm:text-sm";

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10 ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={`relative inline-flex items-center gap-1.5 rounded-full font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${padClass} ${
              opt.disabled
                ? "text-neutral-600 cursor-not-allowed opacity-50"
                : isActive
                ? "text-white font-semibold"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{
                  type: "spring",
                  stiffness: 500,
                  damping: 36,
                  mass: 0.75,
                }}
                className={LIQUID_LENS_CLASS}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
              {typeof opt.count === "number" && opt.count > 0 && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white/[0.07] text-neutral-400"
                  }`}
                >
                  {opt.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface LiquidSliderProps {
  min: number;
  max: number;
  value: number;
  onChange: (value: string) => void;
  ariaLabel?: string;
}

/**
 * Range slider with an optically refracting glass pill thumb over a dark frosted track.
 */
export const LiquidSlider: React.FC<LiquidSliderProps> = ({
  min,
  max,
  value,
  onChange,
  ariaLabel = "Slider",
}) => {
  const [isEngaged, setIsEngaged] = useState(false);
  const clamped = Math.min(max, Math.max(min, value));
  const percent = max > min ? ((clamped - min) / (max - min)) * 100 : 0;

  return (
    <div className="w-full px-4">
      <div className="relative flex items-center h-8 w-full select-none">
        {/* Frosted Track */}
        <div className="relative w-full h-2 rounded-full bg-white/10 border border-white/10 overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-500/80 via-neutral-200/85 to-white"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Refractive Glass Lens Thumb */}
        <div
          aria-hidden="true"
          className={`liquid-refract pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/45 bg-gradient-to-b from-white/35 via-white/15 to-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_6px_16px_rgba(0,0,0,0.7)] transition-transform duration-200 ease-spring ${
            isEngaged ? "w-8 h-5 scale-110" : "w-7 h-4"
          }`}
          style={{ left: `${percent}%` }}
        />

        {/* Native Accessible Range Input */}
        <input
          type="range"
          min={min}
          max={max}
          value={clamped}
          aria-label={ariaLabel}
          onChange={(e) => onChange(e.target.value)}
          onPointerDown={() => setIsEngaged(true)}
          onPointerUp={() => setIsEngaged(false)}
          onPointerCancel={() => setIsEngaged(false)}
          onBlur={() => setIsEngaged(false)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
      </div>
    </div>
  );
};

interface LiquidToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  disabled?: boolean;
}

/**
 * iOS 26 Liquid Glass toggle switch with a spring-driven refractive glass capsule
 * that expands into an optically clear lens while pressed or transitioning.
 */
export const LiquidToggle: React.FC<LiquidToggleProps> = ({
  checked,
  onChange,
  ariaLabel = "Toggle",
  disabled = false,
}) => {
  const [isPressed, setIsPressed] = useState(false);
  const [isMorphing, setIsMorphing] = useState(false);
  const morphTimerRef = React.useRef<number | null>(null);
  const prevCheckedRef = React.useRef(checked);

  React.useEffect(() => {
    if (prevCheckedRef.current !== checked) {
      prevCheckedRef.current = checked;
      setIsMorphing(true);
      if (morphTimerRef.current !== null) {
        window.clearTimeout(morphTimerRef.current);
      }
      morphTimerRef.current = window.setTimeout(() => {
        setIsMorphing(false);
        morphTimerRef.current = null;
      }, 210);
    }
  }, [checked]);

  React.useEffect(() => {
    return () => {
      if (morphTimerRef.current !== null) {
        window.clearTimeout(morphTimerRef.current);
      }
    };
  }, []);

  const triggerToggle = () => {
    if (disabled) return;
    onChange(!checked);
  };

  const engaged = isPressed || isMorphing;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={triggerToggle}
      onPointerDown={() => setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      className={`relative inline-flex h-8 w-[54px] shrink-0 cursor-pointer items-center rounded-full p-[3px] transition-all duration-300 ease-ios focus:outline-none focus-visible:ring-2 focus-visible:ring-white/45 disabled:opacity-50 disabled:cursor-not-allowed ${
        checked
          ? "bg-gradient-to-r from-emerald-500/80 via-emerald-400/85 to-emerald-300/80 border border-emerald-200/45 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_0_20px_-4px_rgba(52,211,153,0.6)]"
          : "bg-white/[0.08] border border-white/15 shadow-[inset_0_2px_6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)]"
      }`}
    >
      {/* Subtle internal glass sheen across the track */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/[0.16] via-transparent to-black/20"
      />

      {/* Spring-animated Liquid Glass Capsule Thumb */}
      <motion.span
        aria-hidden="true"
        animate={{
          x: checked ? 22 : 0,
          scaleX: engaged ? 1.26 : 1,
          scaleY: engaged ? 1.1 : 1,
        }}
        transition={{
          x: { type: "spring", stiffness: 520, damping: 32, mass: 0.72 },
          scaleX: { type: "spring", stiffness: 580, damping: 28 },
          scaleY: { type: "spring", stiffness: 580, damping: 28 },
        }}
        style={{
          transformOrigin: checked ? "right center" : "left center",
        }}
        className={`relative z-10 block h-6 w-6 rounded-full transition-colors duration-200 ${
          engaged
            ? "liquid-refract bg-gradient-to-b from-white/45 via-white/20 to-white/10 border border-white/65 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_6px_18px_rgba(0,0,0,0.45)]"
            : "bg-gradient-to-b from-white via-neutral-100 to-neutral-200/95 border border-white/75 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.95),0_3px_10px_rgba(0,0,0,0.45)]"
        }`}
      >
        {/* Top curved specular highlight inside the glass bead */}
        <span className="pointer-events-none absolute inset-x-1 top-[2px] h-2 rounded-full bg-gradient-to-b from-white/85 to-transparent opacity-90" />
      </motion.span>
    </button>
  );
};
