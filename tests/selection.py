import glob, subprocess,os
os.makedirs("../suzuri-mathjax/out",exist_ok=True)
dirs=glob.glob("target/debug/build/*/*/out")
cmd=['rustc','+1.100.0','--edition=2024','../suzuri-mathjax/tests/selection.rs','-o','../suzuri-mathjax/out/selection']
for d in dirs:cmd+=['-L','dependency='+d]
for lib in ['rope','gpui_sum_tree']:cmd+=['--extern',lib+'='+max(glob.glob('target/debug/build/'+lib+'/*/out/lib*.rlib'),key=os.path.getmtime)]
subprocess.run(cmd,check=True)
binary = "../suzuri-mathjax/out/selection"
before = subprocess.run([binary,"--before"],capture_output=True)
assert before.returncode != 0 and b"Point(6:25) extends beyond row" in before.stderr
subprocess.run([binary],check=True)
