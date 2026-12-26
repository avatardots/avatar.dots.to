import {
  createAvatar,
  type AvatarController,
  type CompanionEvent,
  type AliveOptions,
  type Motion,
  type Mood,
  type Cue,
  type Personality,
} from "./alive.js";
import type { Step, SequenceOptions } from "./timeline.js";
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
        "collection",
        "species",
        "version",
        "config",
        "personality",
        "mood",
        "motions",
        "follow-cursor",
        "paused",
        "sequence",
        "loop-sequence",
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
        if (attr("version") !== null)
          options.version = Number(attr("version")) as Config["version"];
        if (attr("collection"))
          options.collection = attr("collection") as AliveOptions["collection"];
        if (attr("species")) options.species = attr("species")!;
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
        if (attr("sequence") !== null)
          options.sequence = attr("sequence")!
            .split(",")
            .map((m) => m.trim())
            .filter(Boolean) as Motion[];
        if (this.hasAttribute("loop-sequence")) options.loopSequence = true;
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
      react(event: CompanionEvent) {
        this.player?.react(event);
      }
      play(motion: Motion, params?: Omit<Cue, "motion">) {
        this.player?.play(motion, params);
      }
      setMood(mood: Mood, params?: { duration?: number; transition?: number }) {
        this.player?.setMood(mood, params);
      }
      speak(...args: Parameters<AvatarController["speak"]>) {
        return this.player?.speak(...args);
      }
      stopSpeaking() {
        this.player?.stopSpeaking();
      }
      center() {
        this.player?.center();
      }
      lookAt(...args: Parameters<AvatarController["lookAt"]>) {
        this.player?.lookAt(...args);
      }
      sequence(items: readonly Step[], options?: SequenceOptions) {
        this.player?.sequence(items, options);
      }
      stop() {
        this.player?.stop();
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
