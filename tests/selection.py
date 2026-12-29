"""Run both regressions against the same compiled Suzuri text crate."""
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
out = root / "out"
out.mkdir(exist_ok=True)
build = Path("target/debug/build")
text = max(build.glob("text/*/out/libtext-*.rlib"), key=lambda p: p.stat().st_mtime)
cmd = ["rustc", "+1.100.0", "--edition=2024", "--extern", f"text={text}"]
for path in build.glob("*/*/out"):
    cmd.extend(["-L", f"dependency={path}"])

for name in ("selection", "utf8"):
    binary = out / name
    subprocess.run([*cmd, root / "tests" / f"{name}.rs", "-o", binary], check=True)
    if name == "selection":
        before = subprocess.run([binary, "--before"], capture_output=True)
        assert before.returncode != 0 and b"Point(6:25) extends beyond row" in before.stderr
    subprocess.run([binary], check=True)
    print(f"{name} passed")
