import { createElement, forwardRef, useEffect, useRef } from "react";
import {
  createAvatar,
  type AvatarController,
  type AliveOptions,
} from "./alive.js";

// Reuse the controller across ordinary parent renders, and release it on unmount.
export const AliveAvatar = forwardRef<AvatarController, AliveOptions>(
  (props, ref) => {
    const host = useRef<HTMLSpanElement>(null);
    const player = useRef<AvatarController>(undefined);
    const config = JSON.stringify(props);
    useEffect(() => {
      const next = createAvatar(host.current!, JSON.parse(config));
      player.current = next;
      return () => next.destroy();
    }, [config]);
    // An inline callback ref is new on every render. Reattach it separately so
    // that it cannot rebuild the drawing or interrupt an animation.
    useEffect(() => {
      const current = player.current!;
      if (typeof ref === "function") {
        const release: unknown = ref(current);
        return () => {
          // React 19 callbacks can return their own cleanup function.
          if (typeof release === "function") release();
          else ref(null);
        };
      }
      if (ref) {
        ref.current = current;
        return () => {
          ref.current = null;
        };
      }
    }, [config, ref]);
    return createElement("span", { ref: host });
  },
);
