#[path = "../external_math.rs"]
mod external_math;
#[path = "../math_typing.rs"]
mod math_typing;
use math_render::{MathStyle, MathTheme, render_to_svg};
fn main() -> anyhow::Result<()> {
    let data = std::fs::read("out/formulas.json")?;
    let formulas: Vec<serde_json::Value> = serde_json::from_slice(&data)?;
    let command = std::env::current_dir()?.join("bin/suzuri-mathjax");
    let mut times = Vec::new();
    let mut errors = 0;
    let mut output = Vec::new();
    let mut preamble = String::new();
    let mut previous_file = "";
    let mut old_bytes = 0;
    let mut new_bytes = 0;
    for entry in &formulas {
        let file = entry["file"].as_str().unwrap_or_default();
        if file != previous_file {
            preamble.clear();
            previous_file = file;
        }
        let style = if entry["display"] == true {
            MathStyle::Display
        } else {
            MathStyle::Inline
        };
        let source = entry["source"]
            .as_str()
            .ok_or_else(|| anyhow::anyhow!("Expected formula"))?;
        old_bytes += entry["macros"].as_str().unwrap_or_default().len();
        new_bytes += preamble.len();
        let context = &preamble;
        let key = format!("{context}\0{source}");
        let start = std::time::Instant::now();
        match smol::block_on(external_math::render(&command, &key, style, "")) {
            Ok(result) => {
                anyhow::ensure!(result.svg.contains("<svg") && result.width_em > 0.0);
                times.push(start.elapsed().as_micros());
            }
            Err(error) => {
                errors += 1;
                eprintln!("{}:{} {error}", entry["file"], entry["line"]);
            }
        }
        math_typing::append_context(&mut preamble, source);
        let rendered = render_to_svg(source, style, &MathTheme::default());
        output.push(match rendered {
            Ok(value) => serde_json::json!({"svg":value.svg}),
            Err(error) => serde_json::json!({"error":error.root_cause().to_string()}),
        });
    }
    println!("Total context bytes: {old_bytes} -> {new_bytes}. Preview delay under idle: {:?}",math_typing::delay(std::time::Duration::ZERO));
    let cold = times.first().copied();
    times.sort_unstable();
    println!(
        "MathJax through Rust stdio: {errors} failures. Microseconds cold {cold:?} p50 {:?} p95 {:?}",
        times.get(times.len() / 2),
        times.get(times.len() * 95 / 100)
    );
    let _configured = external_math::COMMAND.as_ref();
    std::fs::write("out/ratex.json", serde_json::to_vec(&output)?)?;
    Ok(())
}
