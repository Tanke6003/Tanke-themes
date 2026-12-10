# Tanke Themes

A collection of six carefully crafted dark themes for Visual Studio Code — from deep oceanic blues to neon purples, sunset pinks, full cyberpunk aesthetics and pure grayscale.

Every theme shows up in the theme picker as **Tanke: _name_**, so typing `Tanke` lists the whole collection.

---

## Themes

### Abyss Blue

![Abyss Blue preview](images/previews/abyss-blue.png)

A deep, oceanic dark theme built on rich navy tones. Blue functions, lavender keywords, dusty-rose variables and amber types create a calm yet precise environment for long coding sessions.

| Element    | Color         |
|------------|---------------|
| Background | Deep navy     |
| Keywords   | Soft lavender |
| Functions  | Electric blue |
| Strings    | Ice cyan      |
| Types      | Warm amber    |
| Variables  | Dusty rose    |
| Cursor     | Electric blue |

---

### Velvet Amethyst

![Velvet Amethyst preview](images/previews/velvet-amethyst.png)

A soft purple theme with lavender strings and warm gold constants. Brackets glow in golden yellow. Balanced contrast makes it easy on the eyes across long sessions.

| Element    | Color           |
|------------|-----------------|
| Background | Deep purple     |
| Keywords   | Hot pink        |
| Functions  | Periwinkle blue |
| Strings    | Soft lavender   |
| Types      | Violet          |
| Constants  | Warm gold       |
| Brackets   | Golden yellow   |
| Cursor     | Hot pink        |

---

### Neon Lilac

![Neon Lilac preview](images/previews/neon-lilac.png)

A dark violet theme with vivid neon pink accents. Designed for synthwave aesthetics — glowing cursor, bright bracket highlights, and high-contrast token colors.

| Element    | Color        |
|------------|--------------|
| Background | Dark violet  |
| Keywords   | Neon pink    |
| Functions  | Lilac purple |
| Strings    | Sky blue     |
| Types      | Amber gold   |
| Cursor     | Neon pink    |

---

### Cyber Void

![Cyber Void preview](images/previews/cyber-void.png)

Full cyberpunk aesthetic. Near-black void background with electric cyan functions, hot magenta keywords, neon lime strings, and golden operators. Maximum contrast, maximum impact.

| Element    | Color           |
|------------|-----------------|
| Background | Deep void black |
| Keywords   | Hot magenta     |
| Functions  | Electric cyan   |
| Strings    | Neon lime green |
| Operators  | Neon gold       |
| Types      | Neon teal-mint  |
| Comments   | Steel blue      |
| Cursor     | Hot magenta     |

---

### Rose Dusk

![Rose Dusk preview](images/previews/rose-dusk.png)

A warm, sunset-inspired theme over a deep wine background. Hot pink keywords lead the way, with lavender functions, mint strings, golden types and coral constants keeping every token easy to tell apart.

| Element    | Color         |
|------------|---------------|
| Background | Deep wine     |
| Keywords   | Hot pink      |
| Functions  | Soft lavender |
| Strings    | Mint          |
| Types      | Gold          |
| Constants  | Coral         |
| Cursor     | Hot pink      |

---

### Ash Noir

![Ash Noir preview](images/previews/ash-noir.png)

Pure grayscale, with no color at all: not in errors, not in git status, not in the terminal. Tokens are told apart by brightness and weight: white functions, bold off-white types, bold gray keywords, light gray strings and dim italic comments. Nothing on screen competes with the code.

| Element    | Color                  |
|------------|------------------------|
| Background | Charcoal black         |
| Keywords   | Mid gray, bold         |
| Functions  | Pure white             |
| Strings    | Light gray             |
| Types      | Off-white, bold        |
| Parameters | Silver, italic         |
| Comments   | Dim gray, italic       |
| Cursor     | Pure white             |

---

## Installation

### From a `.vsix` file

1. Download **tanke-themes-1.1.0.vsix** from the [releases page](https://github.com/Tanke6003/Tanke-themes/releases/latest)
2. Install it with:

```bash
code --install-extension tanke-themes-1.1.0.vsix
```

Or drag and drop the `.vsix` file directly into VS Code.

### Selecting a theme

1. Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)
2. Type `Preferences: Color Theme`
3. Type `Tanke` and pick one of: **Tanke: Abyss Blue**, **Tanke: Velvet Amethyst**, **Tanke: Neon Lilac**, **Tanke: Cyber Void**, **Tanke: Rose Dusk** or **Tanke: Ash Noir**

Upgrading from 0.x keeps your current selection: the theme ids in `settings.json` did not change.

---

## Building locally

Requires [vsce](https://github.com/microsoft/vscode-vsce):

```bash
npm install -g @vscode/vsce
vsce package
```

### Regenerating the preview images

The previews and the icon are generated from the theme files. After changing a color, run:

```bash
node scripts/render-images.js
```

It needs Microsoft Edge or Google Chrome installed (set `BROWSER_PATH` to use another Chromium-based browser).

---

## Publisher

**tanke6003** — [GitHub](https://github.com/tanke6003)
