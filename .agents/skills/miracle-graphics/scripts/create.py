"""Create an isolated, editable Miracle scene using only Python's standard library."""
import argparse
import hashlib
from pathlib import Path
import tarfile
import shutil

parser = argparse.ArgumentParser()
parser.add_argument("destination", type=Path)
parser.add_argument("--light", choices=["solnae","mist","sunset"], default="solnae")
parser.add_argument("--tablet", action="store_true")
args = parser.parse_args()
src = Path(__file__).resolve().parents[1]/"assets/solnae.tar.gz"
if hashlib.sha256(src.read_bytes()).hexdigest() != "ad2aee93de8a6b576fe38a8a340294e318db54ac615a837603e9b47296d34289":
    raise SystemExit("Template checksum mismatch")
dest = args.destination.resolve()
if dest.exists():
    raise SystemExit("Choose a new directory. Existing paths are protected.")
dest.mkdir(parents=True)
with tarfile.open(src) as tar:
    for item in tar:
        path = (dest/item.name).resolve()
        if dest not in path.parents or not (item.isdir() or item.isfile()):
            raise SystemExit("Invalid archive member")
        if item.isfile():
            path.parent.mkdir(parents=True, exist_ok=True)
            with tar.extractfile(item) as data, path.open("xb") as out:
                shutil.copyfileobj(data, out)

def change(file, before, after):
    path = dest/"engine"/file
    code = path.read_text(encoding="utf8")
    if code.count(before) != 1:
        raise SystemExit(f"Unexpected template in {file}")
    path.write_text(code.replace(before,after),encoding="utf8")

if args.light!="solnae":
    direction, flux, fog, tint = {
        "mist":("-26, 19, -14","3.6,3.94,4.33",".021",".56,.67,.79"),
        "sunset":("-31, 9, -12","10.1,4.65,1.86",".016","1.34,.58,.21")
    }[args.light]
    change("Renderer.ts","-30, 14.1, -18",direction)
    change("shaders/probes.glsl","9.,6.25,3.24",flux)
    change("shaders/scatter.frag","-len*.013","-len*"+fog)
    change("shaders/output.frag","1.21,.762,.32",tint)
if args.tablet:
    change("Renderer.ts","1843200 /","1048576 /")
    change("shaders/scatter.frag","(.5/18.)","(.5/12.)")
    change("shaders/scatter.frag","i<18","i<12")
    change("shaders/scatter.frag","sun/18.","sun/12.")
print("Created",dest)
