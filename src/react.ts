import { createElement, useId } from "react";
import { generateAvatar, type Options } from "./index.js";
export function Avatar(props: Options) {
  const id = "av" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return createElement("span", {
    dangerouslySetInnerHTML: {
      __html: generateAvatar({ ...props, id: props.id ?? id }),
    },
  });
}
