import {
  collections,
  choices,
  companionStyles,
  companionPalette,
  speciesColor,
  type Collection,
  type Companion,
  type Trait,
} from "./collections.js";
export * from "./collections.js";
const words = (s: string) => s.split(" ");
export const catalog = {
  face: words(
    "oval round square heart long pear diamond box apple kite chin wide soft trapeze bean taper",
  ),
  ears: words("button lobe pointed oval loop folded small wide"),
  eyes: words(
    "open wide almond sleepy happy wink half round tall narrow gaze surprise calm dreamy cat smile stern dot tiny bright arch gentle comic heavy angled lash squint curious tired delight",
  ),
  pupils: words(
    "shine solid twin crescent star ring slit diamond heart cross spiral sparkle",
  ),
  brows: words(
    "classic brush bold arch wave flat high fine hook tuft taper short block curl slash swoop peaks broken feather tilt browline peak double lightning",
  ),
  nose: words(
    "curve button wedge hook round bridge point shadow dot line blush soft wide flat paired bulb",
  ),
  mouth: words(
    "grin smile beam smirk soft open laugh delight gasp pout kiss flat down crooked whistle shy teeth dimple tongue gap wave giggle oops line side sweet cheeky whistle-small cheer amazed unsure relaxed",
  ),
  teeth: words("band twin one fang tongue split lower bite heart braces"),
  hair: words(
    "curly-short bob crop quiff afro buzz sweep ponytail braids bun spikes fringe waves locs side-part double-bun coily fade mop slick shag crown curls puff pixie topknot mohawk long-waves pigtails twists pageboy bouffant comb-over high-top side-curls undercut swoosh bowl waterfall long-straight tuft cloud ringlets twin-puffs loose-bun pompadour flippy layers centre-part braid bald",
  ),
  beard: words(
    "shadow full goatee pencil handlebar chevron soul chinstrap stubble sideburns anchor fork walrus horseshoe thin french curly long box balbo patch pointed painter imperial none",
  ),
  glasses: words(
    "round square cat-eye aviator oval rectangle rimless octagon browline halfmoon butterfly slim heart hexagon goggles wayfarer club diamond soft-square sun none",
  ),
  hat: words(
    "beanie cap beret fedora bucket crown party bow visor boater cowboy sailor tiara headband turban cloche bonnet graduation fez headphones none",
  ),
  jewelry: words(
    "hoop stud drop star cuff double pearl chain triangle moon flower bolt diamond plugs bar hearing-aid none",
  ),
  marks: words(
    "blush freckles mole bandage scar stars stripe hearts glitter dots bridge beauty dimples sun tears paint lightning dust cheeks patch none",
  ),
  shirt: words(
    "hoodie crew stripes polo blazer tank turtleneck henley dungarees sailor jacket scarf v-neck jersey dots zip sweatshirt collar sweater vest bowtie tux check cardigan pendant",
  ),
  neck: words("classic wide slim short sloped high curved angular"),
  extra: words(
    "pin flower badge pocket heart star moon bolt headphones suspenders bow ribbon chain headphones-neck leaf medal choker scarf knot smiley none",
  ),
  background: words(
    "solid halo sunrise hills split diagonal stripe moon rays frame horizon wave arch window steps peak target orbit cross valley fan field slope corner cloud tile petals diamond burst ripple transparent",
  ),
  pattern: words(
    "dots grid plus rings dash diagonal checker stars confetti stripe scales bubbles waves diamonds stitch none",
  ),
  foreground: words(
    "sparkles flecks hearts bolts stars orbit flowers brackets comets rain music bubbles none",
  ),
};
export type Part = keyof typeof catalog;
export const parts = Object.keys(catalog) as Part[];
export const classicStyles = ["pop", "ink", "dots"] as const;
export const styles = [
  ...classicStyles,
  "sketch",
  "soft",
  "retro",
  "pixel",
] as const;
export const classicStyle = (name: string) =>
  classicStyles.some((style) => style === name);
export const shapes = ["square", "circle", "rounded"] as const;
export const palettes = {
  skin: words(
    "ffdfbb ffc192 f1a779 df905c c77b50 ac6241 854733 79412e 663726 f7c6ba",
  ),
  hair: words(
    "241d2a 3e272d 774533 b04b30 ef9938 ffda7d e5dddd 7b54af 206767 2656a8",
  ),
  shirt: words(
    "6c50ee 0a9989 ff664b ffb932 3873ce f78abb 263951 723968 efe3d6 372d3e",
  ),
  background: words(
    "ffc057 f9a89a c1b0ff 99dfc6 89c8fc f9abd5 e9dcbe fbe78e b9dcff cdd7a9",
  ),
  ink: words("201b25 2b2036 192938 162d28 352023"),
  iris: words("583924 3a6582 437357 824674 996327"),
  accent: words("ff674b 7655eb ffbd36 38c1ad ff86af"),
};
export type Color = keyof typeof palettes;
export const colors = Object.keys(palettes) as Color[];
export type Features = Record<Part, string>;
export type Config = {
  collection?: "humans";
  version: 1 | 2 | 3 | 4;
  seed: string;
  style: (typeof styles)[number];
  shape: (typeof shapes)[number];
  features: Features;
  colors: Record<Color, string>;
  offset: number;
};
export type FeatureKey = Part | Trait;
export type Selection = Partial<Record<FeatureKey, string>>;
export type Character = Omit<Config, "features" | "collection"> & {
  collection: Companion;
  features: Selection &
    Pick<Features, "background" | "foreground" | "pattern" | "eyes" | "mouth">;
};
export type Resolved = Config | Character;
export function isCompanion(config: Resolved): config is Character {
  return config.collection !== undefined && config.collection !== "humans";
}
export type Options = Partial<
  Omit<Config, "features" | "colors" | "collection">
> & {
  collection?: Collection;
  species?: string;
  features?: Selection & { expression?: string };
  colors?: Partial<Config["colors"]>;
  background?: string;
  size?: number;
  animated?: boolean;
  id?: string;
};
export const expressions: Record<string, Partial<Features>> = {
  happy: { eyes: "happy", mouth: "grin" },
  surprised: { eyes: "surprise", mouth: "gasp" },
  relaxed: { eyes: "calm", mouth: "soft" },
  curious: { eyes: "curious", mouth: "side" },
  wink: { eyes: "wink", mouth: "smirk" },
};
export const openMouth = words(
  "grin beam open laugh delight teeth tongue gap giggle cheeky cheer amazed",
);
export const closedEyes = words("happy smile arch squint delight");
export const anchors: Record<Part, string> = {
  face: "head",
  ears: "ear",
  eyes: "eye",
  pupils: "eye",
  brows: "brow",
  nose: "nose",
  mouth: "mouth",
  teeth: "mouth",
  hair: "hairline",
  beard: "jaw",
  glasses: "eye",
  hat: "crown",
  jewelry: "ear",
  marks: "cheek",
  shirt: "shoulder",
  neck: "neck",
  extra: "collar",
  background: "canvas",
  pattern: "canvas",
  foreground: "canvas",
};
export const metadata = parts.flatMap((part) =>
  catalog[part].map((id, index) => ({
    part,
    id,
    index,
    styles,
    anchor: anchors[part],
    layers:
      part === "hair"
        ? ["rear", "fringe"]
        : part === "glasses"
          ? ["temples", "frames"]
          : [part],
    colors: (
      {
        hair: ["hair"],
        beard: ["hair"],
        shirt: ["shirt"],
        eyes: ["iris"],
        pupils: ["iris"],
        face: ["skin"],
        ears: ["skin"],
        neck: ["skin"],
        background: ["background"],
      } as Partial<Record<Part, string[]>>
    )[part] ?? ["ink", "accent"],
    requires:
      part === "teeth"
        ? { mouth: openMouth }
        : part === "pupils"
          ? { eyes: catalog.eyes.filter((x) => !closedEyes.includes(x)) }
          : {},
  })),
);
// v1 orders are immutable. Future catalogs must retain these selection pools.
export function numberFor(s: string) {
  let n = 2166136261;
  for (let i = 0; i < s.length; i++)
    n = Math.imul(n ^ s.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
export function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new TypeError("Invalid " + field);
}
// Bias generated portraits toward readable expressions at icon sizes.
// The full catalog is used for the remaining rolls and for manual edits.
const portraitDefaults: Partial<Record<Part, string[]>> = {
  eyes: words(
    "open open wide almond dot gentle round calm lash curious bright",
  ),
  pupils: words("solid shine solid twin solid"),
  nose: words("curve bridge soft curve wedge point button paired"),
  brows: words(
    "classic brush arch wave high fine taper short broken tilt browline",
  ),
  mouth: words(
    "smile grin smirk soft smile shy relaxed dimple cheeky sweet giggle",
  ),
  teeth: words("band band tongue"),
  glasses: words("round round soft-square rimless club aviator wayfarer"),
  marks: words("freckles mole none none dimples beauty none"),
  shirt: words("crew hoodie stripes polo turtleneck collar blazer sweater"),
};

export const backdrop = ["background", "pattern", "foreground"] as const;
export function resolve(o?: Options & { collection?: "humans" }): Config;
export function resolve(o: Options & { collection: Companion }): Character;
export function resolve(o: Options): Resolved;
export function resolve(o: Options = {}): Resolved {
  const { collection = "humans" } = o;
  check(collections.includes(collection), "collection");
  const human = collection === "humans";
  check(o.species === undefined || collection === "critters", "species");
  const {
    seed = "dots",
    style = "pop",
    shape = "square",
    offset = 0,
    version = human && classicStyle(style) ? 2 : 3,
  } = o;
  check(
    version === 1 || version === 2 || version === 3 || version === 4,
    "version",
  );
  check(version >= 3 || classicStyle(style), "style version");
  check(typeof seed === "string" && seed.length <= 120, "seed");
  check(styles.includes(style), "style");
  check(
    human || (version === 3 && companionStyles.some((x) => x === style)),
    "collection style",
  );
  check(shapes.includes(shape), "shape");
  check(Number.isInteger(offset) && Math.abs(offset) <= 5, "offset");
  // All drawing versions use the same category salts and component IDs.
  const pick = (k: string, a: string[]) =>
    a[numberFor("1/" + seed + "/" + k) % a.length];
  const f: Selection = {},
    c = {} as Config["colors"];
  const exp = o.features?.expression;
  if (exp !== undefined) check(Object.hasOwn(expressions, exp), "expression");
  const pools: Partial<Record<FeatureKey, string[]>> = human
    ? catalog
    : {
        ...choices(collection),
        background: catalog.background,
        pattern: catalog.pattern,
        foreground: catalog.foreground,
      };
  const expression = !exp
    ? {}
    : human
      ? expressions[exp]
      : (
          {
            happy: { mouth: "grin" },
            surprised: { mouth: "surprised" },
            relaxed: { mouth: "mellow" },
            curious: { mouth: "smirk" },
            wink: { eyes: "wink", mouth: "smile" },
          } as Record<string, Selection>
        )[exp];
  const overrides: Selection & { expression?: string } = {
    ...expression,
    ...o.features,
    ...(o.species !== undefined ? { species: o.species } : {}),
  };
  for (const k of Object.keys(overrides))
    check(k === "expression" || Object.hasOwn(pools, k), "part");
  for (const k of Object.keys(o.colors ?? {}))
    check(Object.hasOwn(palettes, k), "color");
  for (const k of human ? parts : backdrop) {
    const pool = catalog[k],
      chance = (
        {
          hat: 16,
          beard: 22,
          glasses: 38,
          extra: 26,
          foreground: 42,
          pattern: 24,
          jewelry: 32,
          marks: 62,
        } as Partial<Record<Part, number>>
      )[k];
    let choice = pick(k, pool);
    if (chance && numberFor(seed + k + "chance") % 100 >= chance)
      choice = k === "marks" ? "blush" : "none";
    if (k === "background" && numberFor(seed + "solid") % 3) choice = "solid";
    const common = portraitDefaults[k];
    if (
      version >= 2 &&
      common &&
      choice !== "none" &&
      numberFor(seed + "/favor/" + k) % 4 !== 0
    )
      choice = pick("portrait/" + k, common);
    if (version >= 2 && style === "ink") {
      // Keep the paper quiet by default. Explicit selections still take priority.
      if (k === "pattern" || k === "foreground") choice = "none";
      if (k === "background") choice = "solid";
      if (k === "marks" && choice === "blush") choice = "none";
    }
    f[k] = overrides[k] ?? choice;
    check(pool.includes(f[k]), k);
  }

  if (!human) {
    const defaults: Partial<Record<Trait, string>> = {
      ears: "natural",
      tail: "natural",
      snout: "natural",
      fur: "natural",
      whiskers: "natural",
      panel: "dark",
    };
    const companion = choices(collection);
    for (const k of Object.keys(companion) as Trait[]) {
      const pool = companion[k]!;
      // Start with two eyes available for tracking. A held wink is opt-in.
      const randomPool = k === "eyes" ? pool.filter((x) => x !== "wink") : pool;
      const chosen =
        overrides[k] ?? defaults[k] ?? pick(collection + "/1/" + k, randomPool);
      check(pool.includes(chosen), k);
      f[k] = chosen;
    }
  }
  for (const k of colors) {
    c[k] = (
      o.colors?.[k] ??
      (!human && k === "skin" && collection === "critters"
        ? speciesColor(f.species!)
        : undefined) ??
      (!human && k in companionPalette
        ? pick(
            "companion/" + k,
            companionPalette[k as keyof typeof companionPalette],
          )
        : undefined) ??
      (style === "ink" && k === "background"
        ? version >= 2
          ? "f4f4f2"
          : "f4f2ee"
        : style === "ink" && version >= 2 && k === "iris"
          ? "171717"
          : pick(Object.hasOwn(catalog, k) ? "color/" + k : k, palettes[k]))
    ).replace(/^#/, "");
    check(/^[a-f0-9]{6}$/i.test(c[k]), k);
  }
  if (version === 4 && style !== "ink") {
    // Each shirt has a light complementary paper and a contrasting trim.
    const swatches = [
      "e4d9fc ff693f",
      "ffdfb6 ef525f",
      "b9e8ef 234e73",
      "ded4fa 734fc4",
      "ffd4be ff9933",
      "c3eee4 5c43bb",
      "ffe0a8 e85840",
      "f3cdca 278976",
      "c6daf9 be4433",
      "f9c9ae f4a637",
    ];
    const pair = swatches[palettes.shirt.indexOf(c.shirt)];
    if (pair) {
      const [paper, trim] = pair.split(" ");
      if (!o.colors?.background) c.background = paper;
      if (!o.colors?.accent) c.accent = trim;
    }
  }
  if (o.background === "transparent") f.background = "transparent";
  else if (o.background !== undefined) {
    check(/^#?[a-f0-9]{6}$/i.test(o.background), "background");
    c.background = o.background.replace("#", "");
    f.background = "solid";
    f.pattern = "none";
  }
  if (human && f.hat !== "none" && f.extra === "headphones") {
    if (overrides.extra && !overrides.hat) f.hat = "none";
    else f.extra = "none";
  }
  if (f.background === "transparent") {
    if (
      overrides.pattern &&
      overrides.pattern !== "none" &&
      !overrides.background &&
      o.background === undefined
    )
      f.background = "solid";
    else f.pattern = "none";
  }
  const result = {
    version,
    seed,
    style,
    shape,
    features: f,
    colors: c,
    offset,
  };
  // All required slots in the selected catalog have been validated above.
  return human
    ? { ...result, features: f as Features }
    : { collection, ...result, features: f as Character["features"] };
}
export const serialize = (o: Options) => JSON.stringify(resolve(o));
export function parse(s: string): Resolved {
  const o = JSON.parse(s);
  check(
    o &&
      typeof o === "object" &&
      !Array.isArray(o) &&
      (o.version === 1 ||
        o.version === 2 ||
        o.version === 3 ||
        o.version === 4),
    "configuration",
  );
  return resolve(o as Options);
}
export function batch(
  seed: string,
  count: number,
  o?: Options & { collection?: "humans" },
): Config[];
export function batch(
  seed: string,
  count: number,
  o: Options & { collection: Companion },
): Character[];
export function batch(seed: string, count: number, o: Options): Resolved[];
export function batch(seed: string, count: number, o: Options = {}) {
  check(Number.isInteger(count) && count > 0 && count <= 1000, "count");
  return Array.from({ length: count }, (_, i) =>
    resolve({ ...o, seed: seed + "-" + i }),
  );
}
