# 真 Unicode 标点不被识别（凭空多出强调）

- **症状**：`是**。X**`、`是**，X**`、`是**X。**在` 渲染成粗体，而 CommonMark 判定无强调。
- **根因**：`tree-sitter-markdown-inline/src/scanner.c` 的 `is_punctuation` 只覆盖 ASCII 标点区间；`。`、`，` 等 Unicode P\* 字符被当成「其它」，于是开头分隔符的 left-flanking 判定被放宽。
- **影响面**：所有使用该 grammar 的编辑器（Zed、Suzuri 等）。即使 bump 到含 `9dca2b683` 的 rev 仍然存在——截断修掉后这些字符的分类不变。
- **归属**：`tree-sitter-grammars/tree-sitter-markdown`，**未修**。
- **验证**：见 `emphasis-punctuation-truncation.md` 的验证方式（编辑器内 markers + remark 对照）。
- **可行动作**：按 CommonMark 的 Unicode P\* 类别判定，需要一张范围表；改动面比截断修复大，适合单独提 issue 讨论。
- **状态**：草稿。
