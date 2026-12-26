# AvatarDots developer guide

[Playground](https://avatar.dots.to/developers.html) · [Studio](https://avatar.dots.to/) · [Motion reference](https://github.com/avatardots/avatar.dots.to/blob/main/docs/alive.md)

## Browser without a build step

    <dots-avatar id="helper" seed="Blue" version="4" family="ink"
      personality="curious" follow-cursor></dots-avatar>
    <script defer src="https://avatar.dots.to/sdk.js"></script>

After the element is ready, use its controller. If JavaScript runs before the SDK loads, await `customElements.whenDefined("dots-avatar")`. A changed attribute rebuilds the controller. Read the current controller again after changing attributes.

    const helper = document.querySelector('#helper').controller
    helper.listen()             // persistent listening mood
    helper.think()              // one gesture
    helper.lookAt('#submit')    // track the element as it moves
    helper.center()             // release the target
    helper.setMood('happy', { transition: 450 }) // milliseconds
    helper.celebrate()
    helper.react('success')

Call `lookAt(element)` or `lookAt(x, y)` with normalized coordinates from −1 to 1. A target takes priority over automatic gaze and cursor tracking until released. The target must exist when selected. The SDK respects reduced motion and offscreen visibility. Mood changes settle through the existing pose interpolator. Use Alive → Sequence in the studio to edit timing and preview an introduction.

## Install locally

These scoped packages are prepared for local installation. They have not been released on npm. Clone the [source](https://github.com/avatardots/avatar.dots.to) and use Node 24 with npm.

    git clone https://github.com/avatardots/avatar.dots.to.git
    cd avatar.dots.to
    npm ci
    npm run packages

In a consuming app, install the archives together so npm can resolve the local dependencies. Replace the path with your checkout. Add the archive for your framework in the same command. For static images only, install core alone.

    npm install ../avatar.dots.to/packages-out/avatardots-{core,alive,element}-1.0.0.tgz

The example uses shell brace expansion. In other shells list each file separately. Use the same version of all archives. The legacy avatar-dots-to package and its subpaths remain supported.

| Package | Entry point | Also install |
| --- | --- | --- |
| @avatardots/core | generateAvatar, generateLoop, resolve, parse, serialize | — |
| @avatardots/alive | createAvatar, speechTrack, timeline | core |
| @avatardots/element | registerAvatar | core, alive |
| @avatardots/react | Avatar, AliveAvatar | core, alive, React 18+ |
| @avatardots/vue | AliveAvatar | core, alive, Vue 3.5+ |
| @avatardots/svelte | avatar action | core, alive, Svelte 5 |

## Node and browser

    import { generateAvatar } from '@avatardots/core'
    const svg = generateAvatar({ seed: 'Blue', version: 4, size: 128 })

Pass a distinct id when inlining several SVG strings. Use `version: 3` for critters, bots and blobs. For an image URL, try [this Art 4 SVG](https://avatar.dots.to/api/avatar.svg?seed=Blue&version=4). Use .png or .jpg for static raster output.

    import { createAvatar } from '@avatardots/alive'
    const face = createAvatar({ collection: 'critters', species: 'fox', seed: 'Blue' })
    face.mount('#profile')
    face.sequence(['ear-twitch', 'tail-wag'])
    // On teardown
    face.destroy()

For a bundled web component, import `registerAvatar` from `@avatardots/element` and call it in the browser once. The hosted SDK does this automatically.

## React

    import { AliveAvatar } from '@avatardots/react'
    export function Portrait() {
      return <AliveAvatar version={4} seed="Blue" />
    }

Pass a ref for the controller. Use Avatar for server-rendered static art.

## Vue

    <script setup>
    import { AliveAvatar } from '@avatardots/vue'
    const options = { seed: 'Blue', version: 4 }
    </script>
    <template><AliveAvatar :options="options" /></template>

A template ref exposes the controller on its controller property after mount.

## Svelte

    <script>
      import { avatar } from '@avatardots/svelte'
      const options = { seed: 'Blue', version: 4 }
    </script>
    <span use:avatar={options}></span>

The action dispatches a native avatar-ready event with the controller in detail. Both Vue and Svelte clean up on unmount. Treat options as serializable values.

## Speech

    const clip = document.querySelector('audio')
    await helper.speak(clip)
    // Let the visitor start playback with the audio controls.

For short clips, the browser fetches and decodes the audio locally and estimates mouth movement every 40 ms from amplitude and zero crossings. This is an approximation. Use a same-origin or CORS-enabled file up to 16 MiB and five minutes. Playback, seeking and volume remain under the host's control. The studio never uploads the file. Audio and speech tracks are excluded from exports and shared links.

For explicit articulation, pass timed poses from a speech engine. This mode skips fetching and decoding.

    await helper.speak(clip, [
      { at: 0, open: 0 },
      { at: 0.12, open: 0.8, round: 0.4 },
      { at: 0.28, open: 0.25, smile: 0.6 },
      { at: 0.42, open: 0 }
    ])

Times are increasing media seconds, up to 36,000 cues. Open and round range from 0 to 1, smile from −1 to 1. The track follows currentTime, including seeks and speed changes. Pause the audio to release the mouth temporarily. Call stopSpeaking() to detach, and speak() again for a new source. Controller stop, reset, pause and destroy detach the track without stopping your audio. Explicit setPose channels override speech.
