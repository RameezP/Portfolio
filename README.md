# Portfolio

My portfolio site: a 3D scroll story built with plain HTML, CSS, JavaScript and [Three.js](https://threejs.org). There is no build step, and the avatar is sculpted in code rather than loaded from a model file.

Built with AI assistance (Claude Code). The layout, colours and visual style are inspired by [david-hckh.com](https://david-hckh.com).

## Run it

You need Node.js. On Windows, double-click `start.cmd`. Anywhere else:

```sh
node serve.mjs
```

Then open http://localhost:4400.

## Change it

| File | What it holds |
|---|---|
| `content.js` | All text, links, skills and projects |
| `avatar.js` | The avatar; colours are in `LOOK` at the top |
| `scene.js` | The three 3D scenes |
| `covers.js` | The project pictures |
| `kit.js` | Shared shapes, lights and the 3D colour palette |
| `main.js` | Page content and scrolling |
| `styles.css` | Layout and colours |

## Credits

Three.js (MIT), Urbanist, VT323 and JetBrains Mono (SIL Open Font License). Licences are next to the files.
