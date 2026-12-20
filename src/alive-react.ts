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
    const config = JSON.stringify(props);
    useEffect(() => {
      const player = createAvatar(host.current!, JSON.parse(config));
      if (typeof ref === "function") ref(player);
      else if (ref) ref.current = player;
      return () => {
        player.destroy();
        if (typeof ref === "function") ref(null);
        else if (ref) ref.current = null;
      };
    }, [config, ref]);
    return createElement("span", { ref: host });
  },
);
