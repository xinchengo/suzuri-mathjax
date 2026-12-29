# 拖选时坐标过期导致 panic

- **症状**：拖选过程中 panic：`Point(6:25) extends beyond row …`。
- **最小复现**：Live Preview 在 hit test 与 drag 事件之间折叠/展开块，拖选端点落在已经缩短的行上。
- **根因**：`crates/editor/src/selection.rs:1338`（v0.9.0）直接 `position.to_point(&display_map)`，未按当前布局裁剪；`:1396` 的 head/tail 未按 buffer 裁剪。
- **影响面**：Live Preview + 拖选；崩溃级别。
- **归属**：Zed 血统 crate（`crates/editor`）。Suzuri main 自 v0.9.0 起未改该文件；**Zed 是否受影响未验证**。
- **验证**：`bin/test-selection` → `tests/selection.py`：先以 `--before` 跑 `tests/selection.rs` 断言 panic 文本，再跑补丁版断言 `clip_point` 结果与 11×129 网格的 char-boundary 往返。测的是 buffer/rope 边界，**不是真实鼠标手势**。
- **可行动作**：(1) 在 stock Suzuri 上确认真实手势能复现；(2) 确认 Zed 是否同样受影响；(3) 补 crate 内 `#[test]` 后再提 PR。
- **状态**：本地补丁 `selection-fix.patch`，未上游。
