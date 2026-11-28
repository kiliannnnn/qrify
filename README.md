# QRify

A small, dependency-free QR code generator for the web.

- **Encodes UTF-8 properly** — accents, emoji and CJK all round-trip through real readers.
- **Picks the tightest encoding** — digits and uppercase payloads pack into numeric/alphanumeric mode automatically, producing a smaller code.
- **Renders without a DOM** — `toSVG()` runs during a static build, so you can ship a QR code with zero client-side JavaScript.
- **Ships a `<qr-code>` element** for the cases that genuinely need runtime generation.
- **Verified against a decoder** — the test suite decodes what it generates with ZXing, across all 40 versions and all four error correction levels.

```bash
bun add @kiliannnnn/qrify
```

## Build-time rendering (recommended)

`@kiliannnnn/qrify/core` has no side effects and never touches the DOM, so it works in Astro frontmatter, a Node script, or an edge function. The page gets a plain inline `<svg>` and no JavaScript at all.

```astro
---
import { toSVG } from '@kiliannnnn/qrify/core';

const svg = toSVG(Astro.url.href, { ecc: 'Q', size: 180 });
---
<Fragment set:html={svg} />
```

## The custom element

```js
import '@kiliannnnn/qrify';
```

```html
<qr-code string="https://example.com/some-page"></qr-code>
```

In Astro, put the import in a `<script>` tag so it runs on the client:

```astro
<script>
  import '@kiliannnnn/qrify';
</script>

<qr-code string="https://example.com" dot-color="#999" corner-color="#333"></qr-code>
```

### Attributes

| Attribute | Default | Description |
| --- | --- | --- |
| `string` | *required* | The text to encode. Rendering is skipped when it is missing or empty. |
| `mode` | `auto` | Encoding mode: `auto`, `numeric`, `alphanumeric` or `byte`. |
| `ecc` | `M` | Error correction level: `L`, `M`, `Q` or `H`. Higher survives more damage but needs a bigger code. |
| `dot-color` | `#000000` | Colour of the data modules. Any CSS colour. |
| `corner-color` | `#000000` | Colour of the three finder patterns. |
| `corner-dot-color` | `corner-color` | Colour of the 3×3 centre of each finder pattern. |
| `corner-shape` | `square` | `square` or `rounded`. |
| `corner-radius` | `0.5` | Rounding for `rounded` corners, from `0` (square) to `1` (circular). |
| `bg` | `#ffffff` | Background fill. Use `transparent` to leave it unpainted. |
| `margin` | `4` | Quiet zone in modules. The specification requires 4; lowering it makes scanning less reliable. |
| `shape` | `dots` | `dots` or `squares`. Finder patterns are never drawn as dots. |
| `dot-radius` | `0.5` | Radius of a data dot in modules, from `0.2` to `0.5`. `0.5` fills the module. |
| `size` | — | Width/height in px. Omit to let the code scale to its container. |
| `renderer` | `svg` | `svg` or `canvas`. |
| `label` | derived from `string` | Accessible name for screen readers. |
| `canvas-class` | — | Class applied to the generated `<svg>`/`<canvas>`. |
| `canvas-style` | — | Inline style applied to the generated `<svg>`/`<canvas>`. |

Attributes are live: change any of them and the code re-renders on the next microtask.

### Properties, methods and events

```js
const el = document.querySelector('qr-code');

el.value = 'https://example.com';   // mirrors the `string` attribute
const svg = el.toSVG();             // serialise the current code

el.addEventListener('qrify:render', () => { /* painted */ });
el.addEventListener('qrify:error', (e) => console.warn(e.detail.error));
```

Encoding failures — a payload past capacity, an invalid option — dispatch `qrify:error` and clear the element instead of throwing into the page.

### Styling

The element is `display: block` via a stylesheet (not inline styles), so ordinary CSS wins:

```css
qr-code {
  width: 180px;
}
qr-code > svg {
  border-radius: 0.5rem;
}
```

### A different tag name

`qr-code` is a common name. If it collides, register your own:

```js
import { defineQrify } from '@kiliannnnn/qrify';
defineQrify('kilian-qr');
```

## JavaScript API

```js
import { encode, toSVG, toCanvas, maxBytes } from '@kiliannnnn/qrify/core';

toSVG('https://example.com', { ecc: 'H', shape: 'squares' });   // → '<svg …>'

toCanvas(document.querySelector('canvas'), 'https://example.com', { size: 256 });

const { modules, size, version, ecc, mode } = encode('https://example.com');
// modules is a row-major size × size Uint8Array; 1 is a dark module

maxBytes('H');                  // → 1273
maxLength('H', 'numeric');      // → 3057
```

### Encoding modes

By default the tightest mode the payload allows is chosen, which can shrink the
code by several versions:

| Payload | Mode | Cost per character |
| --- | --- | --- |
| `0123456789` | `numeric` | 3⅓ bits |
| `HTTPS://KILIAN.DEV` | `alphanumeric` | 5½ bits |
| anything else | `byte` | 8 bits per UTF-8 byte |

Alphanumeric mode covers `0-9`, `A-Z` (uppercase only), space and `$%*+-./:`.
Pass `mode` explicitly to override the choice; it throws a `TypeError` if the
payload cannot be represented in the mode you asked for. Payloads are encoded
as a single segment — mixing modes within one code is not supported.

### Options

Both renderers take `ecc`, `margin`, `background`, `dotColor`, `cornerColor`, `cornerDotColor`, `shape`, `dotRadius`, `cornerShape`, `cornerRadius`, `size`, `label` and `minVersion`. `toSVG` also takes `title` and `class`; `toCanvas` also takes `devicePixelRatio`.

```js
// Rounded corners with a coloured ring and a dark centre, and smaller dots.
toSVG('https://example.com', {
  cornerShape: 'rounded',
  cornerRadius: 0.5,       // 0 = square, 1 = circular
  cornerColor: '#6d28d9',  // the 7×7 ring
  cornerDotColor: '#111827', // the 3×3 centre
  dotRadius: 0.4,          // in modules; 0.5 fills the module
  class: 'qr',             // on the root <svg>
});
```

`encode()` throws a `RangeError` when the payload exceeds what a version 40 code can hold, and a `TypeError` for input that is not a string or `Uint8Array`. It never truncates silently.

TypeScript declarations are included.

## Getting codes that actually scan

- **Keep the quiet zone.** `margin="0"` looks tidier and scans worse.
- **Keep the background opaque.** A transparent code on a dark page is unreadable to most readers. If you want light-on-dark, set both `bg` and `dot-color` explicitly rather than relying on the page behind it.
- **Raise `ecc` when you decorate.** The `dots` shape removes roughly a fifth of each module's area, and a smaller `dotRadius` removes more. `Q` or `H` gives a reader more to work with.
- **Keep finder patterns dark against the background.** `cornerColor` and `cornerDotColor` both need strong contrast; the ring and centre are what a camera locks onto first.
- **Give it room.** Below about 2px per module, cameras struggle regardless of what the encoder did.

## Migrating from 1.x

1.x is still on npm, but it had a few problems worth knowing about:

- Importing the package on a server threw `ReferenceError: HTMLElement is not defined`.
- Non-ASCII payloads were silently corrupted (`café` scanned back as an empty string).
- Payloads over 2953 bytes were silently truncated to a code that scanned as the wrong data.
- `observedAttributes` was declared but nothing re-rendered when attributes changed.
- The `canvasClass` / `canvasStyle` attributes in the README never worked, because HTML lowercases attribute names.

What changed in 2.0:

| 1.x | 2.0 |
| --- | --- |
| Renders a `<canvas>` | Renders an `<svg>`; pass `renderer="canvas"` for the old output |
| Error correction fixed at `L` | Defaults to `M`, configurable with `ecc` |
| Byte mode only | Numeric and alphanumeric modes chosen automatically |
| No quiet zone | 4-module quiet zone, configurable with `margin` |
| Transparent background | White background, configurable with `bg` |
| Sized from the parent box at connect time | Sized by CSS, or by the `size` attribute |
| `import '@kiliannnnn/qrify'` only | Plus `@kiliannnnn/qrify/core` for DOM-free rendering |

`<qr-code string="…" dot-color="…" corner-color="…" canvas-class="…" canvas-style="…">` keeps working, and the camelCase spellings from the old README are accepted as aliases.

## Development

```bash
bun install
bun run test       # everything
bun run test:core  # encoder and renderers, no DOM needed
bun run test:dom   # custom element, under jsdom
bun run test:node  # smoke test of the package on Node
bun run typecheck  # validates the published .d.ts files
bun run check      # typecheck + tests
```

The package needs Node 20 or newer. The test suite runs on bun; CI also runs
`test:node` on Node 20, 22 and 24.

## Credits

The encoder core descends from the QR encoder written by tz for the Arduino, carried over from 1.x and refactored here. Everything above it — UTF-8 handling, error correction selection, the renderers and the element — is this package.

## Issues

[github.com/kiliannnnn/qrify](https://github.com/kiliannnnn/qrify)
