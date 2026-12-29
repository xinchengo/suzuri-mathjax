# 过期 soft-wrap 编辑使 block map 错位

- **症状**：延迟的块编辑引用了旧的 soft-wrap 布局：越界构造 `Replace` 区间，或 transforms 与新快照不一致，导致后续块整体偏移。
- **根因**：`crates/editor/src/display_map/block_map.rs:261` 未校验 `start_wrap_row <= end_wrap_row`；`:917` 未校验 edits 与当前 transforms 是否自洽（补丁在不自洽时整篇重建 transforms）。
- **影响面**：折叠/展开与 soft wrap 组合下的显示错位。
- **归属**：Zed 血统 crate。Suzuri main 未改；**Zed 未验证**。
- **验证**：**目前没有自动复现**（无 before/after 断言），仍需补充回归测试。
- **可行动作**：(1) 先写一个能稳定复现的测试（上游化的前提）；(2) 再判断是否值得提。
- **状态**：本地补丁 `wrap-fix.patch`，未上游。
