Optional Webfont Directory
==========================
Place custom TrueType Witch Rune fonts here if desired:
- MadokaRunes-Gothic.ttf
- MadokaRunes-Handwritten.ttf

The application already ships with built-in geometric Gothic & Handwritten
SVG vector paths (src/data/runeSvgPaths.js) for A-Z and 0-9, so it works
immediately without external TTF files. When TTF files are placed here,
CSS @font-face declarations in src/index.css are ready to load them.
