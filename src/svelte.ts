import {
  createAvatar,
  type AliveOptions,
  type AvatarController,
} from "./alive.js";
export function avatar(host: HTMLElement, options: AliveOptions) {
  let controller: AvatarController = createAvatar(host, options);
  let key = JSON.stringify(options);
  function announce() {
    host.dispatchEvent(new CustomEvent("avatar-ready", { detail: controller }));
  }
  const initial = controller;
  queueMicrotask(() => {
    if (controller === initial && host.contains(controller.svg)) announce();
  });
  return {
    update(next: AliveOptions) {
      const config = JSON.stringify(next);
      if (config === key) return;
      key = config;
      controller.destroy();
      controller = createAvatar(host, next);
      announce();
    },
    destroy() {
      controller.destroy();
    },
  };
}
