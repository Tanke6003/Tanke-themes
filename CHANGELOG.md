# Changelog

## 1.1.0

### Added

- Ash Noir: a pure grayscale theme. Errors, git status, diffs and the terminal are gray too; tokens are told apart by brightness, bold and italic.

## 1.0.0

### Added

- The theme picker now shows every theme as **Tanke: _name_**. Theme ids are unchanged, so an existing selection in `settings.json` keeps working.
- Full UI coverage for Velvet Amethyst, Neon Lilac and Rose Dusk: git decorations, peek view, notifications, breadcrumbs, find highlights, gutter, merge conflicts and more no longer fall back to VS Code's default colors.
- HTML and Angular template colors in every theme.
- Bracket pair colors for Abyss Blue.
- Extension icon and preview images.

### Changed

- Rose Dusk: lavender functions, mint strings, gold types and coral constants, so tokens are no longer all shades of pink. Bracket pairs use the same palette, and the terminal's blue and cyan are now actual blue and cyan.
- Cyber Void: comments, punctuation, line numbers, placeholders and inactive panel titles are now readable.
- Terminal colors that were hard to read now have enough contrast: red, green and blue in Abyss Blue, red and blue in Neon Lilac, red in Rose Dusk. "Bright black" is lighter in every theme.
- Slightly brighter comments in Abyss Blue and Velvet Amethyst.

### Fixed

- Abyss Blue: constants now get their amber color from semantic highlighting (`variable.readonly`).
- Neon Lilac: the level 2 bracket pair guide matches its bracket color.
- Velvet Amethyst: HTML attribute names no longer share the string color.
- Repository URL in `package.json`.

## 0.2.0

- Added Rose Dusk.
