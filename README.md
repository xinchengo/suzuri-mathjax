# Suzuri MathJax 0.1.0

Local macOS build for Apple Silicon, Node 24+ and Rust 1.100.0. This requires the patched sibling Suzuri checkout. The stock app has no extension API for replacing the renderer.

## Run

- Run `bin/launch` to open the smoke-test note or `bin/launch /absolute/path/to/post.md` to open a file.
- The profile is under `~/Library/Application Support/Suzuri MathJax`. The stock app remains available. Avoid simultaneously editing the same file in both windows.
- Edit the KL operator in the first block of the fixture. Both inline uses should follow it. While editing an incomplete formula the last valid display is dimmed when the block anchor survives. Leaving a broken formula reveals its source.
- Rebuild the patched editor with `bin/build`. Run `npm ci` after cloning this renderer. The development launcher uses Node from PATH.
- The trusted launcher sets SUZURI_MATH_RENDERER to the absolute executable path. Without that variable the patched build uses built-in RaTeX. There is no project-configurable executable.

## Protocol and limitations

Live Preview keeps blank lines inside a display formula delimited by `$$`. The editor sends the complete source to MathJax, including whitespace-only lines. `display-math.patch` handles this in the Markdown parser.

One local stdio worker receives one JSON-RPC line per formula, method render. Params are source (TeX without delimiters), display (boolean), macros (earlier equations containing definitions or labels). The result contains svg, width_em, height_em and depth_em. Requests run serially. A timeout or transport failure triggers one restart. Math errors are returned to the editor. Nothing is uploaded by the renderer.

MathJax 4 uses mathjax-fira, local STIX and STHeiti outlines for missing characters, and a 256-entry in-memory result cache. Earlier equations are included in Suzuri's cache identity. Supported definitions use braced command names. The preprocessor handles common newcommand, renewcommand and providecommand forms, not arbitrary TeX scoping or redefinition of built-ins. Earlier explicit tag and label pairs on one line support ref and eqref. Tags are typeset alongside the expression. Automatic numbering, forward references, table-cell macro inheritance, complex nested optional arguments and arbitrary HTML or links are outside this prototype. Context collection stops at about 32 KiB and requests are limited to 65536 code units. Use trusted notes.

## Verify

Run `npm test`, `npx tsc` and `npm run corpus`. The last command reads Markdown and MDX from the sibling blog-zh checkout and writes local reports to ignored out/. It uses remark-math, not the editor's Tree-sitter scanner. A nonblank raster checks output availability, not semantic correctness. The local reports contain article excerpts. Keep them private.

## Reproducing the native integration


After `npm run corpus`, run `bin/compare` for the Rust stdio benchmark and side-by-side out/comparison.html. This temporarily links tests/compare.rs into the fork and removes that link on exit. RaTeX is called independently on each original formula, while MathJax gets earlier definitions. Errors count API failures, not visual differences. The HTML report and cache are private local artifacts.

## Drag-selection crash guard

Apply selection-fix.patch after suzuri.patch on a fresh checkout. This separate editor change clips stale drag coordinates against the updated display and buffer before creating anchors. The local build includes both patches. Run bin/test-selection after bin/build to reproduce the original debug panic in a subprocess and validate clipping against the actual compiled rope library. This tests the buffer boundary, not a physical mouse gesture.

## Input and preview scheduling

The external renderer build skips redundant decoration passes for a single caret inside revealed math. Reparse events coalesce for 75 ms of idle time, capped at 220 ms of sustained input before scheduling a pass. Leaving the formula flushes pending work. These are scheduling intervals, not measured keyboard latency. For labelled equations only explicit tag/label pairs are propagated, alongside definition lines. Complex multiline definitions retain the original formula. The tests in math_typing.rs cover the delay calculation and downstream cache identity.

## Scroll build

bin/build uses scroll.toml to optimize the editor, GPUI, text, SVG and Live Preview crates at level 2 in the dev profile. The executable stays in target/debug. Formula widgets now share immutable SVG bytes and a stable atlas key. During bulk loading, completions are grouped into 32 ms batches. bin/test-scroll measures construction of 12 GPUI elements at a time on a sliding window from the gradient descent article. It does not measure overall frame time or GPU latency.

Apply wrap-fix.patch alongside selection-fix.patch on fresh builds. When stale wrap edits cover rows outside the old or new document, or unchanged spans have unequal lengths, the block map reconstructs its transforms for the full document.

## Single-repository macOS build

Use Apple Silicon, Node 24+, Xcode with Metal and Rust 1.100.0. Keep the repository in a writable parent directory with space for a sibling checkout. Run from the repository root.

```sh
npm ci --ignore-scripts
bin/prepare
npm test
bin/test-typing
bin/build
bin/package
bin/install-app
```

The pinned source is [Suzuri v0.9.0](https://github.com/harrywang/suzuri/tree/be7fddaf783787f2cfb8de602382b6bfde4bbbe1). The patch set is authoritative. bin/prepare checks the resulting tree with a temporary index. Use a fresh sibling checkout for upstream upgrades. The local app bundles embedded editor assets, Node 24.14.0 and locked production dependencies. Its ad hoc signature is intended for local use. No Apple notarization is provided. The app in ~/Applications works independently of the development checkout. bin/install-app preserves the previous app under a hidden backup directory in ~/Applications.

CI runs on push and pull requests. A scheduled job checks the patch set against upstream HEAD. Use workflow_dispatch or a version tag for the Apple Silicon ZIP and checksum. Keep local corpus reports and user profiles under ignored out/. Do not publish private fixtures or app profiles.
