use text::{Buffer, BufferId, ReplicaId, ToOffset};
fn main() {
    for (start, c, offset) in [
        (21, "界", 22usize),
        (125, "「", 127usize),
        (127, "🧮", 130usize),
    ] {
        let mut s = "a".repeat(start);
        s.push_str(c);
        s.push_str("$x+y$中文");
        let mut b = Buffer::new(ReplicaId::LOCAL, BufferId::new(1).unwrap(), s.as_str());
        assert_eq!(b.anchor_before(offset).to_offset(&b), start);
        assert_eq!(b.anchor_after(offset).to_offset(&b), start + c.len());
        let cursor = b.anchor_after(start + c.len() + 2);
        for inserted in ["文", "$", "「", "abc", "🌏"] {
            b.edit([(0..0, inserted)]);
            let t = b.text();
            assert!(t[cursor.to_offset(&b)..].starts_with("+y"));
            for i in 0..=t.len() {
                assert_eq!(b.anchor_before(i).to_offset(&b), t.floor_char_boundary(i));
                assert_eq!(b.anchor_after(i).to_offset(&b), t.ceil_char_boundary(i));
            }
        }
    }
}
