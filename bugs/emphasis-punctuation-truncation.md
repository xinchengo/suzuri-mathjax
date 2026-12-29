# `**粗体**` 被降级成斜体（码点截断）

- **症状**：`是**在线梯度下降法**。` 渲染成斜体，两侧各留一个裸星号。
- **最小复现**：分隔符紧邻的字符「低字节落在 ASCII 标点区间」，且分隔符前是非空白非标点字符。
- **根因**：`tree-sitter-markdown-inline/src/scanner.c:29`（pin `b596e73`）是 `is_punctuation(char)`，调用处写成 `is_punctuation((char)lexer->lookahead)`，把 32 位码点截断成 8 位。`在` U+5728 → `0x28` = `(` → 被当成标点 → left-flanking 判定失败 → grammar 改用内侧两个星号凑成单星号斜体。
- **影响面**：`parse_star` / `parse_underscore` / `parse_tilde` 三条路径（`**` `*` `__` `_` `~~`）；CJK 2624/20992 字（1/8，含 在、是、也、为），非 CJK 亦中（西里尔 `р` 已验证）；**双向出错**：漏认（`是__在__。` 强调完全消失）与误认（`是**。X**` 变粗体）。stock Suzuri 与 Zed main 同样中招，与本仓库补丁无关。
- **归属**：源头 `tree-sitter-grammars/tree-sitter-markdown` **已修** —— `9dca2b683`（2025-06-07，PR #200）。Zed fork 的 `split_parser` 分支已含该修复；但 Zed main 与 Suzuri 0.9.0 都 pin 在 `b596e73`（属 `fr-115-fix-serialize-overflow` 分支：含块级 serialize 溢出修复，**不含** casting 修复）。两个分支各有一个修复，没有一个同时有两个。
- **验证**：临时往 `../suzuri/crates/markdown_live_preview/src/tests.rs` 追加 gpui 测试（先 `cp` 备份到 `/tmp/tests.rs.bak`，跑完还原；`set_state` 需要 `ˇ` 光标标记，否则 panic），命令：
  `PATH=~/.cargo/bin:$PATH CARGO_PROFILE_DEV_DEBUG=0 CARGO_INCREMENTAL=0 cargo +1.100.0 test --config ../suzuri-mathjax/scroll.toml -j3 -p markdown_live_preview <name> -- --nocapture`
  14/14 低字节预测命中；CommonMark 参照用 `node` + remark-parse；上游分支/pin 关系用 `gh api` 查。
- **可行动作**：(1) 请 fork 出一个同时含两个修复的 rev（或把 `9dca2b683` cherry-pick 到 `fr-115` 分支），再让 Zed/Suzuri bump pin；(2) 本仓库不需要任何补丁。
- **状态**：草稿（已定位，未提上游）。
