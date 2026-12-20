// Ordered v1 selection pools. Append new options only with a new seed version.
export const collections = ["humans", "critters", "bots", "blobs"] as const;
export type Collection = (typeof collections)[number];
export type Companion = Exclude<Collection, "humans">;
export const companionStyles = ["pop", "ink", "soft"] as const;
const list = (s: string) => s.split(" ");
const common = {
  eyes: list("button oval spark sleepy wide star dot lash wink"),
  mouth: list("smile grin tiny smirk surprised mellow pout cat"),
  cheeks: list("blush freckles bars hearts none"),
};
export const traits = {
  critters: {
    species: list(
      "fox cat dog panda rabbit bear tiger raccoon koala lion wolf otter red-panda hamster deer mouse pig cow sheep shiba beaver leopard squirrel husky",
    ),
    ears: list("natural pointed round floppy tall folded"),
    fur: list("natural fluffy sleek spotted striped blaze"),
    tail: list("natural brush bob curled paddle plume striped long"),
    snout: list("natural button heart oval petite"),
    whiskers: list("natural none long short dots"),
    accessory: list("none scarf bow bandana bell pendant"),
    ...common,
  },
  bots: {
    body: list(
      "rounded-square orb capsule bevel trapezoid dome television octagon bell visor gem pillow helmet hexagon console biscuit arch saucer headphones shield",
    ),
    antenna: list("orb spring twin radar fins none"),
    side: list("disc pad wings vents bolts none"),
    panel: list("dark light lagoon plum"),
    insignia: list("bolt heart star bars power none"),
    eyes: list("led ring dash square pixels happy cross visor wink"),
    mouth: common.mouth,
    cheeks: common.cheeks,
  },
  blobs: {
    body: list(
      "droplet bean cloud star ghost pear dumpling pebble heart flame jelly flower egg loaf crown wave sprout marshmallow puddle mountain moon clover diamond spritz pearlhorn ravioli splat peach bell comet",
    ),
    arms: list("wave mittens nubs float none"),
    feet: list("boots dots paddles none"),
    finish: list("gloss pearl speckle matte band"),
    accessory: list("none leaf cherry bow flower bolt"),
    ...common,
  },
};
export type Trait = { [K in Companion]: keyof (typeof traits)[K] }[Companion];
export const traitNames = [
  ...new Set(Object.values(traits).flatMap(Object.keys)),
] as Trait[];
export function choices(
  collection: Companion,
): Partial<Record<Trait, string[]>> {
  return traits[collection];
}
export const coats = [
  "f88741",
  "ffbd72",
  "be8250",
  "faf6ed",
  "fff6ed",
  "ae714c",
  "ff9e35",
  "9998ae",
  "abaec4",
  "ffcb58",
  "9bacc3",
  "ba8059",
  "d8603b",
  "fbb25b",
  "cc8552",
  "a9a8cc",
  "ffacaf",
  "fffaf1",
  "fff8db",
  "ef974b",
  "b97849",
  "ffbc53",
  "df7849",
  "8699b5",
];
export const paint = list(
  "ff8167 f7bc3a 84db97 41cabb 67c8f8 9e92ff f392c3 ffda57 fff8ed b3a3e8",
);
export const companionPalette = {
  skin: paint,
  iris: list(
    "8cfcde 8ce2ff fff8db ffa9da ffce54 bfb3ff 77ee92 f99985 fffafa c9edff",
  ),
  background: list(
    "fff1cf ffe0d3 eae4ff d4f4ef dbe9ff ffe0ed f5eddf ffd670 b9d8ff f4f4f2",
  ),
};
export const speciesColor = (name: string) =>
  coats[traits.critters.species.indexOf(name)];
