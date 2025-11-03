import { build } from "esbuild";

await build({
  entryPoints: ["src/client.ts"],
  bundle: true,
  outfile: "public/js/client.js",
  platform: "browser",
  target: ["es2020"]
}).then(() => {
  console.log("✓ Client bundled to public/js/client.js");
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
