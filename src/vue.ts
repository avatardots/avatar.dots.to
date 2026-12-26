import {
  defineComponent,
  h,
  ref,
  watch,
  onMounted,
  onUnmounted,
  type PropType,
} from "vue";
import {
  createAvatar,
  type AvatarController,
  type AliveOptions,
} from "./alive.js";
const component = defineComponent({
  name: "AliveAvatar",
  props: {
    options: { type: Object as PropType<AliveOptions>, required: true },
  },
  setup(props, { expose }) {
    const host = ref<HTMLElement>();
    let controller: AvatarController | undefined;
    expose({
      get controller() {
        return controller;
      },
    });
    function draw() {
      if (!host.value) return;
      controller?.destroy();
      controller = createAvatar(host.value, props.options);
    }
    onMounted(draw);
    watch(() => JSON.stringify(props.options), draw);
    onUnmounted(() => {
      controller?.destroy();
      controller = undefined;
    });
    return () => h("span", { ref: host });
  },
});

export type AliveAvatarInstance = InstanceType<typeof component> & {
  readonly controller: AvatarController | undefined;
};
export const AliveAvatar = component as typeof component & {
  new (): AliveAvatarInstance;
};
