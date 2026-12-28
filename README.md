<div align="center">

<img src="docs/banner.webp" alt="A small green blob with a feather on its head, next to a washing machine and a neon sign that says Blob of a Feather" width="100%">

# Blob of a Feather

**A feather fell on you. Its owner lives 254 metres up.**<br>
**You are a blob. That is not an obstacle.**

### [▶&nbsp; Play it in your browser](https://bendiknordeng.github.io/blob-of-a-feather/)

`12 areas` · `24 lost feathers` · `8 secret shortcuts` · `1 long way down`

</div>

<img src="docs/flock.webp" alt="A flock of swallows takes off from a nest on a crescent moon. The smallest one follows" width="100%">

<p align="center"><i>Birds do this every year. The smallest one was a little late.</i></p>

<img src="docs/bird.webp" alt="The smallest bird loses its feathers in mid-air until it is completely bald" width="100%">

<p align="center"><i>It was losing its feathers. One by one. Then all at once.</i></p>

<img src="docs/fall.webp" alt="A single white feather falls from the moon, through space and clouds, down to a neon sign in a scrapyard" width="100%">

<p align="center"><i>One of them fell all the way down.</i></p>

<img src="docs/wake.webp" alt="The feather lands on a sleeping green blob, which wakes up and looks at it" width="100%">

<p align="center"><i>At the very bottom, a blob was asleep. It had never owned anything.</i></p>

Now it owns a feather, and has drawn the only reasonable conclusion: **it is a bird, and it has to return this.**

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

## Under the feathers

No engine, no framework, no dependencies, no build step. The world has no model files, no textures and no sound files: every brick, cloud and feather is made in code when the page loads. Only the fonts are fetched from outside.

| File | What lives there |
| --- | --- |
| [`src/sim.js`](src/sim.js) | The physics: 240 steps a second, deterministic, and unaware that a screen exists |
| [`src/klump.js`](src/klump.js) | The blob: soft body, face, feelings |
| [`src/fugl.js`](src/fugl.js) | Birds, with and without feathers |
| [`src/level.js`](src/level.js), [`src/hoyt.js`](src/hoyt.js) | The level, lower and upper half |
| [`src/scene.js`](src/scene.js), [`src/geo.js`](src/geo.js), [`src/snor.js`](src/snor.js) | Geometry, and the strings that hold up the sky |
| [`src/renderer.js`](src/renderer.js), [`src/shaders.js`](src/shaders.js), [`src/env.js`](src/env.js) | WebGPU, clay and light |
| [`src/audio.js`](src/audio.js), [`src/narrator.js`](src/narrator.js) | Sound, music, and someone with opinions |
| [`src/film.js`](src/film.js), [`src/klipp.js`](src/klipp.js), [`src/fisk.js`](src/fisk.js) | Cutscenes |
| [`src/laer.js`](src/laer.js), [`src/oppe.js`](src/oppe.js) | The tutorial, and everything that helps you see where you are going |
| [`src/main.js`](src/main.js) | The game loop, controls, camera and saving |
| [`tools/klatrer.mjs`](tools/klatrer.mjs) | A bot that looks for a way up |

The code and its comments are in Norwegian. *Klump* means blob and *fjær* means feather. That gets you surprisingly far.

The bot plays without a screen, thousands of attempts at a time, one area at a time. It has never complained:

```sh
npm run climb
```

<div align="center">

**Going up?**

[▶&nbsp; Play](https://bendiknordeng.github.io/blob-of-a-feather/) · [I fell](../../issues/new?template=i-fell.yml)

</div>
