"""Create responsive WebP files without modifying the originals."""
import hashlib
import json
import re
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
raw = (ROOT / "propiedades.js").read_text(encoding="utf-8")
catalog = json.loads(re.sub(r";\s*$", "", re.sub(r"^\s*window\.catalogoUZ\s*=\s*", "", raw)))
manifest_path = ROOT / "scripts" / "images.json"
old = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
manifest = {}
for item in catalog:
    if not item.get("activa") or item.get("ejemplo"):
        continue
    for photo in item["fotos"]:
        source = photo["src"].lstrip("/")
        if source in manifest:
            continue
        original = (ROOT / source).resolve()
        if not original.is_relative_to(ROOT) or not source.startswith("fotos/"):
            raise ValueError("Invalid photo path: " + source)
        digest = hashlib.sha256(original.read_bytes()).hexdigest()
        cached = old.get(source, {})
        if cached.get("sourceSha256") == digest and cached.get("version") == 1 and cached.get("variants") and all((ROOT / v["src"].lstrip("/")).exists() for v in cached["variants"]):
            manifest[source] = cached
            continue
        with Image.open(original) as image:
            image = ImageOps.exif_transpose(image).convert("RGB")
            image.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
            variants = []
            for width in sorted({min(480, image.width), min(960, image.width), image.width}):
                height = max(1, round(image.height * width / image.width))
                derivative = image.resize((width, height), Image.Resampling.LANCZOS)
                relative = Path("fotos/optimizadas") / Path(source).parent.relative_to("fotos") / (Path(source).stem + "-" + str(width) + "w.webp")
                destination = ROOT / relative
                destination.parent.mkdir(parents=True, exist_ok=True)
                derivative.save(destination, "WEBP", quality=82, method=6)
                variants.append({"src": "/" + relative.as_posix(), "width": width, "height": height, "bytes": destination.stat().st_size})
            largest = variants[-1]
            manifest[source] = {**largest, "srcset": ", ".join(v["src"] + " " + str(v["width"]) + "w" for v in variants), "variants": variants, "sourceSha256": digest, "originalBytes": original.stat().st_size, "version": 1}
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
original_bytes = sum(v["originalBytes"] for v in manifest.values())
optimized_bytes = sum(v["bytes"] for v in manifest.values())
print(json.dumps({"photos": len(manifest), "originalBytes": original_bytes, "largestWebPBytes": optimized_bytes, "reductionPercent": round(100 * (1 - optimized_bytes / original_bytes), 1)}))
