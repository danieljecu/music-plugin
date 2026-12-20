import * as esbuild from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const isServe = process.argv.includes("--serve");
const outdir = "dist";

const liveReloadScript = `
    <script>
      new EventSource("/esbuild").addEventListener("change", () => location.reload());
    </script>`;

async function writeIndexHtml() {
  let html = await readFile("public/index.html", "utf8");
  if (isServe) {
    html = html.replace("</body>", `${liveReloadScript}\n  </body>`);
  }
  await writeFile(path.join(outdir, "index.html"), html);
}

async function copyPublicAssets() {
  await cp("public", outdir, {
    recursive: true,
    filter: (source) => path.basename(source) !== "index.html",
  });
}

/** @type {esbuild.BuildOptions} */
const buildOptions = {
  entryPoints: ["src/index.tsx"],
  outdir,
  bundle: true,
  format: "esm",
  target: "es2020",
  sourcemap: isServe,
  minify: !isServe,
  entryNames: "index",
  assetNames: "[name]",
  jsx: "automatic",
  define: {
    "process.env.NODE_ENV": isServe ? '"development"' : '"production"',
  },
  logLevel: "info",
};

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
await copyPublicAssets();
await writeIndexHtml();

if (isServe) {
  const ctx = await esbuild.context(buildOptions);
  await ctx.watch();
  const { host, port } = await ctx.serve({ servedir: outdir, host: "127.0.0.1", port: 3000 });
  console.log(`Dev server running at http://${host}:${port}/`);
} else {
  await esbuild.build(buildOptions);
}
