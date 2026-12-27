use gpui_sum_tree::Bias;
use rope::{Point, Rope};
fn main() {
    let sample = "fty} e^{-x^2}\\,\\mathrm{d}x = \\sqrt{\\pi}\n$$\n\n~~~tex\n\\renewcommand{\\KL}[2]{WRONG}\n~~~\n\nThe fenced example must not change $\\KL{P}{Q}$.\n中文";
    let rope = Rope::from(sample);
    let point = Point::new(6, 25);
    if std::env::args().any(|arg| arg == "--before") {
        println!("{}", rope.point_to_offset(point));
        return;
    }
    assert_eq!(rope.clip_point(point, Bias::Left), Point::new(6, 0));
    for row in 0..=10 {
        for column in 0..=128 {
            let clipped = rope.clip_point(Point::new(row, column), Bias::Left);
            let offset = rope.point_to_offset(clipped);
            assert!(sample.is_char_boundary(offset));
            assert_eq!(rope.offset_to_point(offset), clipped);
        }
    }
    println!("1419 drag endpoints passed");
}
