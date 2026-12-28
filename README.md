<div align="center">

<img src="docs/banner.webp" alt="A small green blob with a feather on its head, next to a washing machine and a neon sign that says Blob of a Feather" width="100%">

# Blob of a Feather

**A feather fell on you. Its owner lives 254 metres up.**<br>
**You are a blob. That is not an obstacle.**

### [▶&nbsp; Play it in your browser](https://bendiknordeng.github.io/blob-of-a-feather/)

`12 areas` · `24 lost feathers` · `8 secret shortcuts` · `1 long way down`

</div>

---

<img src="docs/bird.webp" alt="The smallest bird in the flock loses its feathers one by one until it is completely bald" width="100%">

The smallest bird in the flock was losing its feathers. One by one. Then all at once.

<img src="docs/wake.webp" alt="A feather lands on a sleeping blob, which wakes up and looks at it" width="100%">

At the very bottom, a blob was asleep. It had never owned anything. Then it owned a feather, and drew the only reasonable conclusion: **it is a bird, and it has to return this.**

What follows is a climbing game in the tradition of games that do not love you back.

## Play

**[bendiknordeng.github.io/blob-of-a-feather](https://bendiknordeng.github.io/blob-of-a-feather/)**, in a browser with WebGPU, such as a recent Chrome, Edge or Safari. You need two hands, and someone in the next room who does not mind the noises.

Or run it yourself. There is nothing to install and nothing to build, as long as you have Node:

```sh
npm start        # http://localhost:5177
```

| Mode | What happens when you fall |
| --- | --- |
| 🟢 **Easy** | Each floor closes behind you. You lose a little. |
| 🔴 **Hardcore** | Nothing closes. You lose all of it. |

## Things a blob can do

### Bounce

<img src="docs/mattress.webp" alt="The blob drops from a container onto a pink mattress, flies fifteen metres up, grabs the side of a car, and slides off" width="100%">

Pink things are bouncy. The further you fall, the higher you go. This clip shows a perfect fifteen-metre mattress jump, followed by what usually comes after one.

If you see a faint pink glow along the bottom of the screen, there is a mattress down there. Probably.

### Sling

<img src="docs/sling.webp" alt="The blob throws half of itself at a spool, stretches like taffy and slings itself on top of a container" width="100%">

Throw half of yourself at a spool, stretch, let go. The faster you arrive, the harder it throws you.

### Be two blobs

<img src="docs/split.webp" alt="The blob leaves half of itself on a button, hops away as a tiny blob, and calls the other half home" width="640">

Leave half of you on a button. It stays there, asleep, doing its job. The rest of you is small, cannot sling and cannot hop in the air, but fits through nets. Call the other half home when you miss it.

### Land badly

<img src="docs/splat.webp" alt="The blob hits the ground, splatters in every direction, and slowly pulls itself together" width="640">

You will pull yourself together. You always do.

> [!TIP]
> Press <kbd>Space</kbd> **exactly** as you hit the ground after a long fall, and you get 80 % of the height back. Mashing the button does nothing. We checked, because you are going to.

## Controls

| Key | Does |
| --- | --- |
| <kbd>←</kbd> <kbd>→</kbd> | Crawl. Keep holding, and you roll. Turns the aim while you charge, steers in the air |
| <kbd>Space</kbd> | Hold to charge, let go to jump. Once more in the air. Near a spool: grab, stretch, sling |
| <kbd>↑</kbd> <kbd>↓</kbd> | Climb walls, straighten the aim, let go. <kbd>↑</kbd> in the air: parachute |
| <kbd>E</kbd> | Leave half of you behind, or call it home |
| <kbd>Q</kbd> | Hold to look around |
| <kbd>H</kbd> | A hint. No judgement |
| <kbd>R</kbd> | Hold to go back to the last safe place (Easy only. Some judgement) |
| <kbd>Enter</kbd> | Skip a film |
| <kbd>F</kbd> <kbd>M</kbd> <kbd>Esc</kbd> | Fullscreen, mute, pause |

Game controllers and touch screens work too. On touch: drag on the left to steer, hold on the right to charge.

## Questions nobody should have to ask

<details>
<summary><b>Do I need the feathers?</b></summary>

No. You can reach the top with only the one that hit you. But the bird gets back exactly what you bring, and has to fly with it.
</details>

<details>
<summary><b>Where are the shortcuts?</b></summary>

Yes.

(They only open once you have climbed as high as they lead. A shortcut is for people who have already taken the long way.)
</details>

<details>
<summary><b>There is a light, far up. It looks friendly. Should I go to it?</b></summary>

It does look friendly.
</details>

<details>
<summary><b>I am stuck. Spoil something.</b></summary>

- **The Scrapheap:** the button on the car opens the hatch in the ceiling, but only while something is on it. You have two halves.
- **The Workshop:** one magnet runs while the button is held, the other while it is not. You can call your half home while you hang there.
- **The Clockwork:** the plates swap every time you hop. Also when you hop in the air.
- **The Rooftops:** fall from the highest thing you can find, into the lowest.
- Everything above that, you have earned the right to be confused by. Press <kbd>H</kbd>.
</details>

## Under the feathers

No engine, no framework, no dependencies, no build step. The world has no model files, no textures and no sound files: every brick, cloud, goose and splat is made in code when the page loads. Only the fonts are fetched from outside.

| File | What lives there |
| --- | --- |
| [`src/sim.js`](src/sim.js) | The physics: 240 steps a second, deterministic, and unaware that a screen exists |
| [`src/klump.js`](src/klump.js) | The blob: soft body, face, feelings |
| [`src/fugl.js`](src/fugl.js) | Birds, with and without feathers |
| [`src/level.js`](src/level.js), [`src/hoyt.js`](src/hoyt.js) | The level, lower and upper half |
| [`src/scene.js`](src/scene.js), [`src/geo.js`](src/geo.js), [`src/snor.js`](src/snor.js) | Geometry, and the strings that hold up the sky |
| [`src/renderer.js`](src/renderer.js), [`src/shaders.js`](src/shaders.js), [`src/env.js`](src/env.js) | WebGPU, clay and light |
| [`src/audio.js`](src/audio.js), [`src/narrator.js`](src/narrator.js) | Sound, music, and someone with opinions |
| [`src/film.js`](src/film.js), [`src/klipp.js`](src/klipp.js), [`src/fisk.js`](src/fisk.js) | Cutscenes. Do not read the last one |
| [`src/laer.js`](src/laer.js), [`src/oppe.js`](src/oppe.js) | The tutorial, and everything that helps you see where you are going |
| [`src/main.js`](src/main.js) | The game loop, controls, camera and saving |
| [`tools/klatrer.mjs`](tools/klatrer.mjs) | A bot that looks for a way up |

The code and its comments are in Norwegian. *Klump* means blob, *fjær* means feather, and *fisk* is none of your business.

The bot plays without a screen, thousands of attempts at a time, one area at a time. It has never complained:

```sh
npm run climb
```

---

## The way down

You have to climb it from the bottom. The README lets you fall.

<table>
<tr><td align="right"><b>254 m</b></td><td>🌙 A nest. Somebody is waiting.</td></tr>
<tr><td align="right"><b>232 m</b></td><td><img src="docs/12-orbit.webp" alt="The Orbit" width="640"><br>Every little world thinks it is the floor.</td></tr>
<tr><td align="right"><b>211 m</b></td><td><img src="docs/11-constellations.webp" alt="The Constellations" width="640"><br>Touch every star in a picture, and the picture becomes a thing. For a while.</td></tr>
<tr><td align="right"><b>190 m</b></td><td><img src="docs/10-northern-lights.webp" alt="The Northern Lights" width="640"><br>Down is a matter of opinion here, and there is a button for it.</td></tr>
<tr><td align="right"><b>169 m</b></td><td><img src="docs/09-bubble-works.webp" alt="The Bubble Works" width="640"><br>Someone makes bubbles. Someone else grows cacti. They do not speak.</td></tr>
<tr><td align="right"><b>148 m</b></td><td><img src="docs/08-flyway.webp" alt="The Flyway" width="640"><br>A goose can carry half of you. All of you is a different conversation.</td></tr>
<tr><td align="right"><b>127 m</b></td><td><img src="docs/07-thunderhead.webp" alt="The Thunderhead" width="640"><br>Lightning strikes copper. It is very punctual about it.</td></tr>
<tr><td align="right"><b>106 m</b></td><td><img src="docs/06-sky.webp" alt="The Sky" width="640"><br>Gravity has almost given up on you. Use that.</td></tr>
<tr><td align="right"><b>86 m</b></td><td><img src="docs/05-wires.webp" alt="The Wires" width="640"><br>This is where they waited for the smallest one. For a long time, by bird standards.</td></tr>
<tr><td align="right"><b>66 m</b></td><td><img src="docs/04-rooftops.webp" alt="The Rooftops" width="640"><br>The chimneys are connected. Whatever speed you fall in with, you fly out with.</td></tr>
<tr><td align="right"><b>41 m</b></td><td><img src="docs/03-clockwork.webp" alt="The Clockwork" width="640"><br>Every hop flips the day.</td></tr>
<tr><td align="right"><b>20 m</b></td><td><img src="docs/02-workshop.webp" alt="The Workshop" width="640"><br>Magnets do not care what you are. Only about what is on the button.</td></tr>
<tr><td align="right"><b>0 m</b></td><td><img src="docs/01-scrapheap.webp" alt="The Scrapheap" width="640"><br>Oh. Hello again.</td></tr>
</table>

<div align="center">

**You fell 254 metres.**

[Climb back up](#blob-of-a-feather) · [Tell someone about it](../../issues/new?template=i-fell.yml)

</div>
