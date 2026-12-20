import {
  createAvatar,
  type AvatarController,
  type AliveOptions,
  type Motion,
  type Mood,
  type Cue,
  type Personality,
} from "./alive.js";
import type { Config } from "./catalog.js";

// Explicit registration keeps the main package safe to import on a server.
export function registerAvatar() {
  if (customElements.get("dots-avatar")) return;
  customElements.define(
    "dots-avatar",
    class extends HTMLElement {
      static observedAttributes = [
        "seed",
        "size",
        "family",
        "config",
        "personality",
        "mood",
        "motions",
        "follow-cursor",
        "paused",
        "sequence",
      ];
      private root = this.attachShadow({ mode: "open" });
      private player?: AvatarController;
      private mounted = false;
      get controller() {
        return this.player;
      }
      connectedCallback() {
        this.mounted = true;
        this.mount();
      }
      private mount() {
        this.player?.destroy();
        this.player = undefined;
        const host = document.createElement("span");
        this.root.replaceChildren(host);
        const attr = (name: string) => this.getAttribute(name);
        const options: AliveOptions = JSON.parse(attr("config") ?? "{}");
        const alive = { ...options.alive };
        if (attr("seed") !== null) options.seed = attr("seed")!;
        if (attr("size")) options.size = Number(attr("size"));
        if (attr("family")) options.style = attr("family") as Config["style"];
        if (attr("personality")) {
          alive.personality = attr("personality") as Personality;
          delete alive.motions;
        }
        if (attr("mood")) alive.mood = attr("mood") as Mood;
        if (attr("motions") !== null)
          alive.motions = attr("motions")!
            .split(",")
            .map((m) => m.trim())
            .filter(Boolean) as Motion[];
        if (this.hasAttribute("follow-cursor")) alive.followCursor = true;
        this.player = createAvatar(host, {
          ...options,
          alive,
          paused: this.hasAttribute("paused") || options.paused,
        });
        Object.assign(this.player.svg.style, {
          display: "block",
          maxWidth: "100%",
          height: "auto",
        });
        if (attr("sequence"))
          this.player.sequence(
            attr("sequence")!
              .split(",")
              .map((m) => m.trim())
              .filter(Boolean) as Motion[],
          );
        this.dispatchEvent(new CustomEvent("ready"));
      }
      attributeChangedCallback() {
        // During HTML upgrade the initial attributes are delivered before connection.
        if (this.mounted) this.mount();
      }
      disconnectedCallback() {
        this.mounted = false;
        this.player?.destroy();
        this.player = undefined;
      }
      play(motion: Motion, params?: Omit<Cue, "motion">) {
        this.player?.play(motion, params);
      }
      setMood(mood: Mood, params?: { duration?: number }) {
        this.player?.setMood(mood, params);
      }
      lookAt(x: number, y: number) {
        this.player?.lookAt(x, y);
      }
      pause() {
        this.player?.pause();
      }
      resume() {
        this.player?.resume();
      }
    },
  );
}
