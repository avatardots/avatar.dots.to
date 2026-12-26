# Alive SDK

[Alive 4 speech, element tracking and timed mood changes](developers.md) · [Interactive examples](https://avatar.dots.to/developers.html)

Use **Alive → Playground** in the studio to audition a mood and a personality. **Autopilot** chooses which actions play on their own and adjusts timing and strength. **Reactions** maps pointer entry, click and inactivity to individual actions. **Sequence** lets you build a one-shot or looping introduction. Choose a preset or add up to eight motions. Select a step to change its position, wait time, duration or strength. Play starts from the beginning. Stop cancels the preview. The time next to Play includes waits and accounts for the speed set in Autopilot. Share links carry these settings too. **Embed avatar** copies HTML for the exact portrait and behavior, including the introduction. Load the script only once per page.

[Compare three synchronized sequences](alive-2.gif)

## Collections and app events

    <dots-avatar collection="critters" species="fox" seed="Blue"
      personality="curious" sequence="ear-twitch,tail-wag"></dots-avatar>
    <script defer src="https://avatar.dots.to/sdk.js"></script>

The element exposes `react(event)` and the controller provides the same method. For an empty element with the ID `assistant`, use the browser SDK as follows.

    const bot = DotsAvatar.createAvatar({
      collection: 'bots',
      seed: 'Blue',
      personality: 'cheerful',
      features: { body: 'rounded-square', eyes: 'led', antenna: 'spring' }
    })
    bot.mount('#assistant')
    bot.followCursor(true)
    bot.play('boot-up')

    // In a handler when work starts
    bot.setMood('thinking')
    bot.react('loading')

    // When the operation succeeds
    bot.setMood('happy')
    bot.react('success')

Call `destroy()` when the character is removed. The original `createAvatar(element, options)` signature works with every collection. The optional nested `alive.personality` takes precedence over the top-level shortcut. React and the HTML element accept the same collection choices. For more than one custom feature on the element, pass the studio's generated JSON in `config`.

| Event | Humans | Critters | Bots | Blobs |
| --- | --- | --- | --- | --- |
| message-received | raise-brows | ear-twitch | boot-up | wobble |
| loading | think | sniff | processing | stretch |
| success | smile | tail-wag | charging | bounce |
| error | frown | frown | glitch | squish |
| user-idle | sleep | purr | sleep | sleep |
| achievement-unlocked | celebrate | celebrate | celebrate | split |

Each event plays once. Use a looping sequence for a longer wait. The shared `celebrate` gesture also wags a critter's tail, lights a bot's panel or bounces a blob. Each collection offers a different list through `motionsFor(collection)`.

- Critters add `ear-twitch`, `tail-wag`, `sniff`, `pant` and `purr`.
- Bots add `boot-up`, `scan`, `glitch`, `charging` and `processing`.
- Blobs add `squish`, `stretch`, `bounce`, `wobble` and `split`.

Switching collections in the editor translates unsupported cues into shared gestures. For example, a tail wag becomes a celebration. Undo restores the original sequence. Standalone looping SVGs keep the three ambient motions described below. Interactive reactions and full choreography need the SDK.

## Alive 2

Expressions use the selected mouth’s width, curve, corner heights and tooth treatment. During a tilt the hair and dangling earrings trail the head, while shoulder motion stays small. The saved artwork stays still on pause or reduced motion. All drawing versions use the current interactive player.

Enable **Breathe** for gentle posture changes and **Look around** for occasional glances. A personality influences the pace of automatic motion. Authored cues retain their requested timing. Set `motions: []` for direct control. Pointer tracking returns to center after 2.6 seconds of stillness, or 4.2 seconds with Curious. A manual lookAt target remains until center, another gaze command or a new tracked pointer movement.

## HTML

    <dots-avatar id="helper" seed="fox" version="3" family="ink" size="144"
      personality="curious" mood="happy" follow-cursor
      sequence="wink,nod"></dots-avatar>
    <script defer src="https://avatar.dots.to/sdk.js"></script>

The element registers when the script loads. Run commands after the element connects, for example in a button handler after page load.

    const helper = document.querySelector('#helper')
    await customElements.whenDefined('dots-avatar')
    helper.play('smile')
    helper.controller.sequence(['wink', 'celebrate'])

The element exposes play, sequence, stop, setMood, lookAt, pause and resume. Its controller exposes the complete API. Removing the element cleans up the controller. Changing the attributes recreates it. The optional JSON config attribute accepts the same options as createAvatar. Individual attributes override it. The family attribute sets the illustration style. Use motions="blink,breathe" for an explicit list or motions="" for manual control. Add `loop-sequence` to repeat the sequence. Use paused to start still. Pausing discards any sequence, including an initial sequence. Start a new one after resuming.

The script also exposes window.DotsAvatar.createAvatar. To bundle registration yourself, import registerAvatar from `avatar-dots-to/element` and call it in the browser. The same custom element works in framework templates that support native elements.

## JavaScript and TypeScript

Build and install the local package as described in the [README](../README.md#typescript). Mount into an empty container. This replaces its contents. Destroy the controller before reusing or removing that container.

    import { createAvatar } from 'avatar-dots-to/alive'

    const helper = createAvatar(document.querySelector('#portrait')!, {
      seed: 'fox',
      version: 3,
      style: 'pop',
      size: 160,
      features: { eyes: 'open', glasses: 'round' },
      alive: {
        personality: 'curious',
        mood: 'neutral',
        followCursor: true,
        speed: 1,
        frequency: 1,
        intensity: 1,
        hover: 'raise-brows',
        click: 'wink',
        idle: 'yawn',
        idleSeconds: 45
      }
    })

    // In a successful form submission handler
    helper.setMood('happy', { duration: 3000 })
    helper.play('nod')
    helper.play('blink', { duration: 220, intensity: 0.9 })

    // On another event
    helper.sequence(['look-around', { motion: 'smile', duration: 1500 }, 'wink'])

    // When the view is removed
    helper.destroy()

## Behavior and motion

Personalities supply default automatic motions. Choose calm (the default), curious, cheerful, sleepy, energetic, shy, professional, mischievous or custom. Each profile is an editable list. Passing an explicit motions array replaces it. Use an empty array to turn off all automatic actions. Event reactions are independent and default to none. Selecting a different profile resets the automatic list. Moods are neutral, happy, curious, thinking, sleeping, sleepy, excited, sad and surprised.

| Control | Effect |
| --- | --- |
| `play(name, { duration, delay, intensity })` | Trigger a single action. All options are optional. A new play of the same motion replaces its active cue. |
| `sequence(items, { loop })` | Replace queued and active cues with up to 64 names or cue objects. The studio supports eight steps. Repeating is opt-in. |
| `playback` | Read the current motion, zero-based index, waiting flag and fractional progress through the full sequence. Returns undefined outside a sequence. |
| `stop()` | Cancel actions and the sequence. Keep the current mood, gaze, reactions and automatic settings. |
| `setPersonality(name)`, `configure(patch)` | Change defaults, reactions and timing without remounting. |
| `setMood(name, { duration })` | Set a persistent mood or override it temporarily for the requested milliseconds of active time. |
| `lookAt(x, y)`, `center()` | Aim within −1 to 1. Positive coordinates mean right and down. Release the target with center. Pointer tracking updates the target on movement. |
| `pause()`, `resume()`, `reset()` | Pause returns to the saved artwork and clears cues. Resume restarts automatic behavior. Reset clears cues, gaze, external pose and temporary mood while retaining configuration. |
| `destroy()` | Remove the SVG, observer, animation frame and event handlers. |

All action names work for play, automatic motion lists and reactions.

- **Eyes** — blink, double-blink, wink, look-around, raise-brows
- **Expression** — smile, laugh, yawn, frown, surprise, think, blush, skeptical, kiss
- **Body and reactions** — breathe, nod, shake, tilt, celebrate, sleep

Durations are 80–60,000 milliseconds. Each delay is a wait of 0–60,000 milliseconds **before** its motion. Playback speed scales both values. Speed ranges from 0.5 to 2. Frequency ranges from 0.25 to 3 and controls gaps between automatic actions. Intensity ranges from 0 to 1. Idle fires once after 2–3,600 seconds without pointer or keyboard activity, then waits for new activity. Hover and click target the SVG. Enter and Space also trigger click. Pointer tracking is opt-in. Coordinates stay on the page.

A mood is the base pose. Cues can overlap. The latest cue takes precedence on shared channels, then the underlying mood returns. The head faces forward at rest. Closed eyes, an eye patch or sunglasses can hide gaze changes. Each instance has its own IDs, clock and randomized automatic timing. Hidden tabs and offscreen avatars suspend playback. The system reduced-motion preference displays the original still drawing.

## Timing a sequence

In TypeScript, type the list with the SDK’s exported Step type. In JavaScript, omit the import and type annotation.

    import type { Step } from 'avatar-dots-to/alive'
    const intro: Step[] = [
      'think',
      { motion: 'surprise', delay: 200, duration: 900, intensity: 0.8 },
      'celebrate'
    ]
    helper.svg.addEventListener('dots-sequence-end', () => {
      helper.setMood('happy')
    }, { once: true })
    helper.sequence(intro)

To run a repeating sequence instead, use the loop option.

    helper.sequence(['blink', { motion: 'smile', delay: 500 }], { loop: true })
    // Call helper.stop() to return to automatic behavior.

The `dots-sequence-end` event bubbles through the custom element when a finite sequence completes naturally. Stopping, replacing or cancelling a sequence does not emit it. An explicit play call or a reaction can overlay the sequence. Automatic gestures and idle reactions wait until the sequence finishes. A delayed standalone play call lets both continue during the wait. Breathing and pointer tracking remain active when enabled.

Pass `sequence: intro` and optionally `loopSequence: true` to createAvatar or the React component for playback on mount. For custom rendering tools, `timeline(intro).at(elapsedMs)` returns the step, waiting flag, sequence progress and local phase at a given playback time. It works without a browser.

## React

    import { useRef } from 'react'
    import { AliveAvatar } from 'avatar-dots-to/alive-react'
    import type { AvatarController } from 'avatar-dots-to/alive'

    export function Profile() {
      const avatar = useRef<AvatarController>(null)
      return <>
        <AliveAvatar ref={avatar} seed="fox" alive={{ personality: 'cheerful' }} />
        <button onClick={() => avatar.current?.play('wink')}>Wink</button>
      </>
    }

The interactive component mounts on the client. The existing Avatar export from `avatar-dots-to/react` still supports server rendering.

## Driving individual channels

The behavior layer samples poses, and the rig applies them to inline SVG groups. External adapters can supply a partial pose on each input update. Supplied fields take priority over cues. Each call replaces the previous external pose.

    helper.setPose({ leftBrow: 0.8, rightBrow: -0.3 })
    helper.setPose({ open: 0.6, smile: 0.3 })
    helper.setPose({}) // release external control

Use 0–1 for open, close, wink, blush and pucker, −1 to 1 for x, y, brows, leftBrow, rightBrow, asymmetry and smile, and −5 to 5 for tilt and sway (degrees), lift and shift (SVG units). This is an extension point for a future speech or tracking adapter. The SDK does not access the microphone, process audio or include an AI service.

## Image-only environments

For an img tag without JavaScript, the SVG endpoint supports `?alive=true&motions=blink,breathe,look-around`. Omit motions for just blinking and breathing. Use `generateLoop` from `avatar-dots-to/loop` for the same script-free SVG locally. For interactive cues use the SDK. Static SVG, PNG and JPG exports preserve the saved portrait independently of its live expression. JPG flattens transparency onto white.
