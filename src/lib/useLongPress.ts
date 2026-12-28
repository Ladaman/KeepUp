import { useRef, type MouseEvent, type TouchEvent } from "react";

/**
 * Long-press (or right-click) opens a context menu. Android and desktop fire `contextmenu`;
 * iOS Safari doesn't, so a touch timer covers it. Check `consumeClick()` in the element's
 * onClick so the click that can follow a long press doesn't also trigger the tap action.
 */
export function useLongPress(onLongPress: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);

  const cancel = () => {
    clearTimeout(timer.current);
    start.current = null;
  };

  return {
    /** True if this click ends a long press (and should be ignored). Resets the flag. */
    consumeClick(): boolean {
      const wasLongPress = fired.current;
      fired.current = false;
      return wasLongPress;
    },
    handlers: {
      onTouchStart(e: TouchEvent) {
        fired.current = false;
        const t = e.touches[0];
        if (!t) return;
        start.current = { x: t.clientX, y: t.clientY };
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          fired.current = true;
          start.current = null;
          navigator.vibrate?.(10);
          onLongPress();
        }, 500);
      },
      onTouchMove(e: TouchEvent) {
        const t = e.touches[0];
        if (t && start.current && Math.hypot(t.clientX - start.current.x, t.clientY - start.current.y) > 10) cancel();
      },
      onTouchEnd: cancel,
      onTouchCancel: cancel,
      onContextMenu(e: MouseEvent) {
        e.preventDefault();
        if (fired.current) return; // the touch timer already opened the menu
        const duringTouch = start.current !== null;
        cancel();
        if (duringTouch) fired.current = true; // swallow a click that may follow the touch
        onLongPress();
      },
    },
  };
}
