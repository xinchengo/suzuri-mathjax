#[path = "../formula_svg.rs"]
mod formula_svg;
use formula_svg::FormulaSvg;
use std::{hint::black_box, time::Instant};
fn main() -> anyhow::Result<()> {
    let documents: Vec<String> = serde_json::from_slice(&std::fs::read("out/scroll.json")?)?;
    let cached: Vec<_> = documents.iter().cloned().map(FormulaSvg::new).collect();
    let mut old = Vec::new();
    let mut new = Vec::new();
    for index in 0..500 {
        let start = index % (documents.len()-12);
        let t = Instant::now();
        for document in &documents[start..start+12] {
            black_box(gpui::svg().data(black_box(document.as_bytes())));
        }
        old.push(t.elapsed().as_nanos());
        let t = Instant::now();
        for svg in &cached[start..start+12] {
            black_box(black_box(svg).paint(gpui::black()));
        }
        new.push(t.elapsed().as_nanos());
    }
    old.sort_unstable(); new.sort_unstable();
    println!("12 formula widgets per sample, 500 samples. Before/after (ns) median {} / {}, p95 {} / {}",old[250],new[250],old[475],new[475]);
    Ok(())
}
