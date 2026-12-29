# citation 光标的字节偏移非法

- **症状**：citation 光标解析越界或落在非 char boundary 上（panic 或取错 key）；展开的已删除 hunk 占用 multibuffer 字节但不对应活文件字节。
- **根因**：`crates/citations/src/bibliography.rs:388` 未校验 offset 上界与 char boundary；`crates/citations/src/open_source.rs:56` 把 multibuffer offset 当 buffer offset 用；`crates/text/src/text.rs:2662/3423/3450` 的 `anchor_at` 走 `to_offset`，对过期的 display offset 会 assert 或把两端都向左取整（补丁引入 `to_anchor_offset`）。
- **影响面**：多字节文本（中文/emoji）+ diff 展开 + citation。
- **归属**：Zed 血统。Suzuri main 未改；**Zed 未验证**。
- **验证**：`bin/test-selection` → `tests/selection.py` 编译 `tests/utf8.rs`（只链 `text` rlib），断言 `界`/`「`/`🧮` 与多次编辑后 anchor 落在 floor/ceil char boundary。**没有** `--before` 断言，原故障未自动复现。
- **可行动作**：(1) 补 before 断言；(2) 拆成三处独立改动（citations 两处 + text 一处）分别上游化。
- **状态**：本地补丁 `utf8.patch`（0.1.1），未上游。
