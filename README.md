# Suzuri MathJax 0.1.1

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

MathJax 4 uses mathjax-fira and local STIX and STHeiti outlines for missing characters. Earlier equations are included in Suzuri's cache identity. Supported definitions use braced command names. The preprocessor handles common newcommand, renewcommand and providecommand forms, not arbitrary TeX scoping or redefinition of built-ins. Earlier explicit tag and label pairs on one line support ref and eqref. Tags are typeset alongside the expression. Automatic numbering, forward references, table-cell macro inheritance, complex nested optional arguments and arbitrary HTML or links are outside this prototype. Context collection stops at about 32 KiB and requests are limited to 65536 code units. Use trusted notes.

## Renderer memory and isolation

The Node worker keeps one MathJax instance. Creating a new TeX input jax on every miss permanently registers a new mathtools tag class in MathJax 4.1.3. Keep requests serial and run `\begingroupSandbox` as a separate conversion before each uncached formula. The renderer then applies the supplied context again. This isolates TeX definitions across edits and documents. It provides no process or security isolation.

One text measurement hook uses the active request's editor font. On success or error the worker restores the font, clears measurements cached under the shared font alias, resets tag state and mathtools options, and replaces the color model so `\definecolor` cannot affect the next request. These resets use MathJax 4.1 internals. Recheck the isolation tests when upgrading MathJax.

| Worker LRU | Payload budget | Entry limit |
| --- | ---: | ---: |
| Formula results | 16 MiB | 256 |
| Native text outlines | 4 MiB | 256 |

Each cache charges two bytes per UTF-16 code unit in the key and SVG. Hits refresh recency. An oversized result is returned without caching it. The budgets exclude object overhead, native font data, other V8 allocations and the editor's Rust and GPU caches. They do not cap process memory.

## Verify

Run `npm test`, `npx tsc` and `npm run corpus`. The last command reads Markdown and MDX from the sibling blog-zh checkout and writes local reports to ignored out/. It uses remark-math, not the editor's Tree-sitter scanner. A nonblank raster checks output availability, not semantic correctness. The local reports contain article excerpts. Keep them private.

### Memory regression check

Run `node --expose-gc tests/memory.ts` for 600 synthetic formulas or `node --expose-gc tests/memory.ts out/formulas.json` after a successful corpus run. Each check renders four passes, compares the complete result hashes and reports JS heap usage after forced collection. It fails if the fourth pass retains at least 16 MiB more than the second. Use the same corpus and Node version when comparing hashes across revisions. This measures the renderer heap only. The running macOS app uses its bundled sources, so rebuild the package and relaunch the updated app to pick up renderer changes.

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
mkdir -p out && swiftc packaging/font.swift -o out/font
npm test
bin/test-typing
bin/build
bin/test-selection
bin/package
bin/install-app
```

The pinned source is [Suzuri v0.9.0](https://github.com/harrywang/suzuri/tree/be7fddaf783787f2cfb8de602382b6bfde4bbbe1). The patch set is authoritative. bin/prepare checks the resulting tree with a temporary index. Use a fresh sibling checkout for upstream upgrades. The local app bundles embedded editor assets, Node 24.14.0 and locked production dependencies. Its ad hoc signature is intended for local use. No Apple notarization is provided. The app in ~/Applications works independently of the development checkout. bin/install-app preserves the previous app under a hidden backup directory in ~/Applications.

CI runs on push and pull requests. A scheduled job checks the patch set against upstream HEAD. Manual workflow runs build the Apple Silicon ZIP and checksum as an Actions artifact. Pushing a matching `vX.Y.Z` tag builds the pinned revision, runs the native regressions and publishes a GitHub Release after checksum verification. Match the tag to package.json and CFBundleShortVersionString. Keep local corpus reports and user profiles under ignored out/. Do not publish private fixtures or app profiles.

### 0.1.1

This release preserves blank lines in display math, supports explicit TeX colors, and reuses the renderer with isolated macros and bounded SVG caches. See [bug notes](bugs/) for reproduction details and known limitations.

Run `bin/prepare` to apply all five patches. The utf8.patch resolves citation cursors in the live buffer, skips deleted hunks and normalizes invalid raw byte offsets with anchor bias. The first invalid raw anchor logs a backtrace. Run `bin/test-selection` after building for the UTF-8 and drag regressions.

The renderer uses the note font for MathJax mtext, including TeX `\text{}`, with CoreText fallback. Other math stays in Fira Math. For development or tests run `mkdir -p out && swiftc packaging/font.swift -o out/font`. Packaging builds this helper automatically.
