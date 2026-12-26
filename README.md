# avatar.dots.to • Avatar studio

Draw a portrait from a seed, change just the eyebrows, or lock your favorite haircut and shuffle everything else. The editor, TypeScript library and HTTP handler share the same SVG renderer. No account or image service is needed.

[Open the studio](https://avatar.dots.to/) · [Try four live examples](https://github.com/avatardots) · [Read the Alive guide](docs/alive.md)

## Art 4 · Alive 4 · Developer 1

![Nine same-seed comparisons across seven human styles, with Art 3 on the left and Art 4 on the right](docs/art-4.png)

Use **Drawing version** beside the style picker to compare the same human portrait. Art 4 adds shaped hair highlights and cuts, cheek and eye detail, stitched clothing, lens reflections and coordinated colors for new seeds. Switching versions keeps your selected colors. Run `node test/art4.mjs` after building to regenerate the comparison.

Open **Alive → Voice** to animate speech from a local clip. Use **Sequence** to select a numbered time segment and edit its delay, duration and strength. Gray shows the wait before a gesture. The SDK can also follow an element, interpolate moods and play timed mouth shapes across all four collections.

[Open the developer playground](https://avatar.dots.to/developers.html) · [Install the six local packages](docs/developers.md) · [Speech and timing](docs/developers.md#speech)

## Collections 1.0

![Blue, Plum, Coco and Nova as humans, critters, bots and blobs](docs/collections.png)

Each row uses the same seed and backdrop across **Humans**, **Critters**, **Bots** and **Blobs**. Switch collections above the editor to keep the current seed, personality and coordinated colors. From the untouched Pepper example, new collections open in Pop. Edited portraits carry compatible styles forward. The studio remembers your edits when you switch back to a collection with the same seed and preserves locked choices across shuffles. The gallery lets you choose a collection, style, animal species and personality. Hover or focus a portrait to preview its behavior. Selecting it opens it in the studio with your current crop.

| Collection | Starting designs | Editable examples |
| --- | --- | --- |
| Humans | Seven drawing styles | Hair, brows, glasses, clothing |
| Critters | 24 species | Ears, fur, tail, snout, whiskers, neckwear |
| Bots | 20 shells | Antenna, side panels, display, badge |
| Blobs | 30 silhouettes | Arms, feet, finish, accessories |

Companions support Pop, Soft and Ink. Use version 3 or omit the version. Omitting `collection` retains the existing human generator. The library exports `collections`, `traits` and `companionStyles` for building pickers. Use `isCompanion(config)` to narrow a saved `Resolved` configuration before reading collection-specific fields. Animal features set to `natural` follow the species. Set a specific value to keep the same ears or tail across species. The `skin` palette slot controls fur or shell color and `iris` supplies the display color on dark screens.

    generateAvatar({ collection: 'critters', species: 'fox', seed: 'Blue',
      features: { ears: 'pointed', fur: 'fluffy', accessory: 'scarf' } })
    generateAvatar({ collection: 'bots', seed: 'Blue',
      features: { body: 'rounded-square', eyes: 'led', antenna: 'spring' } })
    generateAvatar({ collection: 'blobs', seed: 'Blue',
      features: { body: 'star', finish: 'gloss' } })

### Reading saved configurations in TypeScript

Earlier versions returned a human `Config` from `parse()`. It now returns `Resolved`, which can also describe a companion. Existing human-only tools can keep their original function signatures by checking the collection when they load a file.

    import { parse, isCompanion, type Config } from 'avatar-dots-to'

    function readHuman(json: string): Config {
      const identity = parse(json)
      if (isCompanion(identity)) throw new TypeError('Expected a human portrait')
      return identity
    }

## Alive 3.0

![One seed responding to the same application events](docs/collections.gif)

Try **Alive → Reactions** to send the same app event to different characters. All collections share 20 motions. Each new collection adds five of its own. See [motions, event mappings and examples](docs/alive.md#collections-and-app-events).

## Art 3

![Two seeds in Pop, Ink, Dots, Sketch, Soft, Retro and Pixel](docs/styles-3.png)

The studio opens in **Ink**. Change the style below the palette to redraw the same character. Use the drawing version menu to compare Art 3 and Art 2 on classic styles. Undo restores the previous edit.

| Style | Drawing |
| --- | --- |
| Ink | Black silhouettes, tapered hair strokes and light cast shadows. Background and iris colors are editable. |
| Pop | Saturated clothing, contour shading and bright eyes. |
| Dots | Rounded square faces and simple eyes with fixed pupils and nose. |
| Sketch | Loose double contours, diagonal pencil hatching and muted color. |
| Soft | Pastel tints, softer outlines, large eyes and cheek color. |
| Retro | Heavy outlines, halftone shadows and pie-cut pupils. |
| Pixel | Stepped hair and face silhouettes and block eyes. Small accessories retain vector details. |

### Same seeds, different drawings

![Six pairs drawn with v2 on the left and v3 on the right](docs/art-3.png)

**Versioning.** The studio starts new human portraits at version 4. Saved configurations keep their drawing version. Unversioned SDK, web component and HTTP requests for Pop, Ink and Dots continue to use version 2. For the original seed-only portraits, specify version 1. The four additional styles support versions 3 and 4 and select version 3 automatically when omitted.

Use `generateAvatar({ ...parse(saved), version: 3 })` to redraw saved parts without rerolling. For HTTP use [a versioned example](https://avatar.dots.to/api/avatar.svg?version=3&style=ink&seed=gallery27). In a shared or copied configuration, styling and motion options are separate.

## Alive SDK

Open **Alive** in the studio to preview 20 motions on your portrait, choose moods and personalities, set up hover, click and idle reactions, or choreograph a sequence. Start with a preset, rearrange the steps, tune the delay, duration and strength of each motion, and play it once or on a loop. Copy the interactive embed to use the same portrait on another site.

    <dots-avatar seed="fox" version="3" family="ink" personality="curious" size="160"></dots-avatar>
    <script defer src="https://avatar.dots.to/sdk.js"></script>

[Compare the same sequences before and after](docs/alive-2.gif) · [Read the JavaScript, React and HTML guide](docs/alive.md)

## Run locally

Use Node.js 24.2 or newer and npm.

    git clone https://github.com/avatardots/avatar.dots.to.git
    cd avatar.dots.to
    npm ci
    npm run dev

Open the URL Vite prints. Enter a seed and press Enter, browse the tabs, click a thumbnail or use the dice to change one feature. The lock protects the selected category on Shuffle. A color lock also keeps its color. Manual edits, loading a gallery portrait and resetting can replace locked choices. The sliders control moves the facial features vertically. Use the link icon to copy a snapshot of the current identity. The URL fragment contains the configuration including the seed, so use a nonpersonal identifier. Share links include Alive settings and the opening sequence. Pause and locks are local editor preferences.

The gallery can export its current 16 portraits together as a ZIP. Download a still SVG, PNG, JPG or a portrait JSON configuration. JPG uses a white matte. A separate looping SVG blinks and breathes. To reproduce a hand-edited portrait, use the saved configuration, since a seed alone only identifies the starting portrait.

## TypeScript

Build with `npm run build`. Run `npm pack` locally and install the resulting tarball into your application with npm. No registry release is required. The core library needs no browser or native renderer.

    import { generateAvatar, resolve, serialize, parse, batch, catalog } from 'avatar-dots-to'

    const portrait = resolve({
      seed: 'cobalt',
      version: 3,
      style: 'pop',
      shape: 'rounded',
      features: { hair: 'bob', glasses: 'round', expression: 'happy' },
      colors: { shirt: '176354' }
    })
    const svg = generateAvatar({ ...portrait, size: 256, id: 'member7' })
    const saved = serialize(portrait)
    const restored = parse(saved)
    const team = batch('team', 12, { style: 'ink' })

Use a unique `id` beginning with a letter for each inline instance in one document. Standalone files may use the default. React 18+ consumers can import `Avatar` from `avatar-dots-to/react` and render `<Avatar seed="cobalt" size={80} animated />`. The wrapper derives an instance ID with useId. The core returns a string. Catch TypeError for invalid sizes, colors, styles or component IDs.

- `catalog` lists the IDs by category. `metadata` lists drawing anchors, layers and dependencies. Use `features` to replace individual choices. Expressions include happy, surprised, relaxed, curious and wink. Explicit features take precedence.
- `palettes` exposes color roles. Supply six hex digits with an optional leading hash. Use `background: 'transparent'` or a solid hex color to override a generated backdrop. Select background artwork under `features.background`.
- Supported shapes are square, circle and rounded. Sizes range from 16 to 2048 pixels. The vertical offset is an integer from −5 to 5. Animation defaults to off in the library and follows reduced motion when enabled.
- All versions hash each category separately and select from ordered pools. Versions 2 through 4 favor readable expressions and simpler Ink backgrounds. Explicit selections take precedence. Keep those pools and drawings stable for existing identities. Introduce a new version with its own pools before expanding them. Each serialized configuration records the choices and palette independently of seed selection. Rendering size, ID and motion are presentation options.
- Hidden features keep their selections where possible. Closed eyes conceal pupils, closed mouths conceal teeth, hats adapt the hairline, and transparent backgrounds disable patterns. An explicit pattern replaces a generated transparent backdrop with a solid base. An explicit headphone accessory takes precedence over generated headwear. If both conflicting parts are explicit, transparency or headwear wins. Distinct configurations can look identical. No total count is inferred by multiplying the catalog sizes.

## HTTP images

For the production build, run `npm run build` then `npm start`. The Node server defaults to 127.0.0.1 on port 3000. Configure HOST and PORT for your environment. It serves the compiled site, sdk.js and all three image endpoints. Install the complete locked dependency set on the server for Sharp support. The library tarball excludes server dependencies. A static file host alone cannot serve dynamic requests.

    /api/avatar.svg?collection=critters&species=fox&accessory=scarf&seed=Blue
    /api/avatar.png?collection=bots&body=orb&antenna=spring&seed=Blue
    /api/avatar.jpg?collection=blobs&body=star&finish=gloss&seed=Blue
    /api/avatar.svg?seed=cobalt&style=ink&size=128&animated=true
    /api/avatar.png?seed=cobalt&size=512&hair=bob&glasses=round&color.shirt=176354
    /api/avatar.jpg?seed=fox&size=512
    /api/avatar.svg?seed=fox&alive=true&motions=blink,breathe,look-around
    /api/avatar.svg?seed=plum&shape=circle&background=transparent

Use seed, style, shape, version, offset, size, animated, expression, component keys or color.ROLE. Use config with URL-encoded serialized JSON for a complete edited portrait. The background parameter takes a color or transparent. For a particular background design use config. PNG and JPG are always static. SVG is still by default. Malformed options return 400, unknown API routes return 404, and successful images are publicly cacheable for one day. Keep private data out of URLs. For a public deployment configure traffic limits and disable query logging at the hosting layer. The intended domain is avatar.dots.to.

## Vercel

Import the repository as a Vite project with Node.js 24 and the default dependency installation. The build compiles the library into dist/ and the browser application into site/. Keep the full build dependencies available so Vercel can bundle Sharp for PNG rendering. The three Node functions in api/ use the same handler as the local server. No environment variables or database are required. Verify the three image endpoints and sdk.js after deployment.

## Contributing artwork

For companions, register the feature pool in `src/collections.ts` and its editor group in `web/studio.ts`. Preserve the selection order for existing seeds. Draw centered SVG layers in `src/critters.ts` or `src/companion.ts`. Bot and blob outlines live in `src/shells.ts`. Keep the eyes near the local y = −6 line. Bind motion in `src/companion-rig.ts` and define poses or shared fallbacks in `src/behavior.ts`. Keep the resting rig visually identical to the still renderer. Run `npm test` and `npm run visual` before reviewing contact sheets.

After building, `node test/collections-sheet.mjs` regenerates the comparison and all three contact sheets. With Chromium and FFmpeg installed, `node test/collections-motion.mjs` produces the four-way GIF and a local MP4 using seed Blue with explicit features and a single browser clock.

### Human portraits

The 240 × 240 coordinate system centers the face locally at (120, 121). Version 2 maps this point to (120, 112) and scales both hair and face by 0.8 horizontally and 0.92 vertically. Keep pupils on the local x = 0 axis of each mirrored eye. Head width and height control the hairline, ears, jaw and eye spacing. Eyes sit on the shared eye line, eyebrows follow their eyes, and the mouth and nose use the vertical offset. The renderer draws background, back hair, neck, clothing, ears, face, facial details, front hair, frames, headwear and foreground. Masks confine pupils and teeth. Review both sides of each overlap.

1. Choose a stable lowercase ID and add it to a new version of the relevant pool in src/catalog.ts. Document anchors and dependencies.
2. Draw the paths in src/index.ts in the matching order. Version 2 hair paths live in src/hair.ts by ID. Use the existing drawing helpers, palette roles and scoped definitions. Update editor thumbnails and compatibility behavior if needed.
3. Render a fixed seed with and without the new part. Check small and large sizes, related components and the three treatments. Include the examples and test evidence in your pull request.

## Checks and visual evidence

    npm run format
    npm run lint
    npm test
    npx playwright install chromium
    npm run visual
    npm run sheets
    node test/showcase.mjs

On macOS the browser suite uses installed Chrome. Elsewhere install Playwright Chromium. The engine suite validates 10,000 seeded portraits, exercises each catalog entry, compares a bounded set of raster outputs and checks the API and React wrapper. Browser checks cover editing, sharing, exports and responsive layouts. Inspect the generated contact sheets and screenshots under evidence/. The showcase script rebuilds the tracked social image and version comparison. The local development API uses the compiled renderer, so restart npm run dev after engine changes.

## Artwork and rights

The portraits, logo and backgrounds use original vector geometry created for this project. The cover is generated from the same renderer. Tiny Supply and Winkfold informed the visual research. Their artwork is not bundled. The interface uses Lucide icons and DM Sans and Space Grotesk from Fontsource. Preserve the licenses provided with those packages.

The owner has not selected a license for the code, source artwork or generated portraits. No additional reuse permission is granted here. Third-party components remain under their respective licenses.

### Reproducing the Art 3 and Alive 2 comparisons

Build the base revision `f2893a9` in a separate checkout with `npm ci && npm run build`. Build this checkout the same way, install Chromium as above and make FFmpeg available on PATH. From this checkout run the following command with the base SDK path.

    node test/compare.mjs /path/to/base/site/sdk.js

The script generates the PNG sheets and animated GIF under docs and a local MP4 under evidence. Both SDKs run on the same browser clock. Matching pairs use the same style, seed, crop, size and cues with automatic motions disabled. The style sheet shows new styles side by side since they had no earlier renderer.
