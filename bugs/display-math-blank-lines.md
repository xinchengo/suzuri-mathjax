# `$$` 内的空行拆散公式

- **症状**：`$$…$$` 之间有空行时，Markdown 把后续行当成新块（`+ c` 变成列表项），公式被拆开或不渲染。
- **最小复现**：`$$\na\n\n+b\n$$\n` —— 期望一个公式，实际被拆成多块。
- **根因**：`crates/markdown_live_preview/src/markdown_live_preview.rs` 按 tree-sitter 的块结构遍历，不认跨块的 `$$…$$`。补丁新增 `claim_display_math`（跨兄弟块配对）、放宽块内跳过条件、并丢弃与已认领区域重叠的行内分隔符。
- **影响面**：所有含空行的多行公式；Live Preview 专属。
- **归属**：Suzuri 自有 crate（Zed 没有这个 crate）。上游 main 在 v0.9.0 之后只动了表格单元格（`411e04ecd`），未修此问题。**注意**：补丁改变了块解析语义，上游可能视为设计选择，需先讨论再提。
- **验证**：补丁自带 `src/tests.rs` 的 `test_display_math_across_blank_lines` / `test_display_math_respects_block_boundaries`；渲染器侧另有 `npm test` 的 "blank lines inside display math preserve the aligned equation"。
- **可行动作**：(1) 向上游确认是否接受「跨块认领 `$$`」；(2) 若接受，拆成「解析修复 + 测试」的独立 PR。
- **状态**：本地补丁 `display-math.patch`，未上游。
