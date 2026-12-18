import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
const template = await readFile("portrait/index.html", "utf8");
for (const name of ["portrait", "rails"]) {
  const files =
    name === "rails"
      ? ["Left-bearing", "Right-drive", "reference-horn", "Bearing-check-only", "Horn-check-only"]
      : ["01_bridge", "02_end_hook_print_two", "06_servo_fit_shim"];
  const models = await Promise.all(
    files.map(async (file) =>
      (await readFile(name + "/" + file + ".stl")).toString("base64"),
    ),
  );
  const { outputFiles } = await build({
    entryPoints: ["portrait.js"],
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
    target: "es2020",
    define: {
      RAILS_PAGE: String(name === "rails"),
      STL_DATA: JSON.stringify(models),
    },
  });
  const html = template.replace(
    '<script type="module" src="../portrait/app.js"></script>',
    () =>
      "<script>" +
      outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
  if (!html.includes("<script>")) throw Error("Missing script placeholder");
  await writeFile("dist/" + name + "/index.html", html);
}
