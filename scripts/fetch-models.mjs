/**
 * Downloads the YAMNet tfjs model + class map into public/models/yamnet/
 * so the app works without hitting a CDN at runtime.
 * Run once: npm run fetch-models  (output is gitignored)
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT_DIR = path.join(process.cwd(), "public", "models", "yamnet");

// TFHub was folded into Kaggle Models; tfhub.dev download URLs are kept
// working via redirects. Try each base until one serves the manifest.
const MODEL_BASES = [
  {
    manifest: "https://tfhub.dev/google/tfjs-model/yamnet/tfjs/1/model.json?tfjs-format=file",
    shard: (p) => `https://tfhub.dev/google/tfjs-model/yamnet/tfjs/1/${p}?tfjs-format=file`,
  },
  {
    manifest: "https://storage.googleapis.com/tfhub-tfjs-modules/google/tfjs-model/yamnet/tfjs/1/model.json",
    shard: (p) => `https://storage.googleapis.com/tfhub-tfjs-modules/google/tfjs-model/yamnet/tfjs/1/${p}`,
  },
];

const CLASS_MAP_URL =
  "https://raw.githubusercontent.com/tensorflow/models/master/research/audioset/yamnet/yamnet_class_map.csv";

async function fetchBuffer(url) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

await mkdir(OUT_DIR, { recursive: true });

let saved = false;
for (const base of MODEL_BASES) {
  try {
    const modelJson = await fetchBuffer(base.manifest);
    await writeFile(path.join(OUT_DIR, "model.json"), modelJson);
    console.log(`saved model.json (from ${base.manifest})`);

    const manifest = JSON.parse(modelJson.toString());
    const shardPaths = (manifest.weightsManifest ?? []).flatMap((g) => g.paths ?? []);
    for (const shard of shardPaths) {
      const data = await fetchBuffer(base.shard(shard));
      await writeFile(path.join(OUT_DIR, shard), data);
      console.log(`saved ${shard} (${(data.length / 1024 / 1024).toFixed(1)} MB)`);
    }
    saved = true;
    break;
  } catch (err) {
    console.warn(`source failed: ${err.message}`);
  }
}
if (!saved) {
  console.error(
    "Could not download the YAMNet model from any source. The app will fall back to loading it from the CDN in the browser."
  );
  process.exitCode = 1;
}

try {
  await writeFile(
    path.join(OUT_DIR, "yamnet_class_map.csv"),
    await fetchBuffer(CLASS_MAP_URL)
  );
  console.log("saved yamnet_class_map.csv");
} catch (err) {
  console.warn(`class map download failed: ${err.message}`);
}
console.log(`done → ${OUT_DIR}`);
