import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import webpack from "webpack";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.resolve(rootDir, "dist");
const tmpBuildDir = path.resolve(rootDir, ".build");
const tscBin = path.resolve(rootDir, "node_modules/.bin/tsc");

function runWebpack(config) {
  return new Promise((resolve, reject) => {
    webpack(config, (err, stats) => {
      if (err) return reject(err);
      if (!stats) return reject(new Error("Webpack returned no stats."));
      if (stats.hasErrors()) {
        return reject(new Error(stats.toString({ colors: false, errors: true })));
      }
      resolve(stats);
    });
  });
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} kB`;
}

async function build() {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.rmSync(tmpBuildDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  // 1. Type-check & emit ESM JS + declarations into .build/ using TypeScript 7.
  execFileSync(
    tscBin,
    [
      "-p",
      path.resolve(rootDir, "tsconfig.build.json"),
      "--emitDeclarationOnly",
      "false",
      "--outDir",
      tmpBuildDir,
      "--sourceMap",
      "true",
      "--declaration",
      "false",
      "--declarationMap",
      "false",
    ],
    { cwd: rootDir, stdio: "inherit" }
  );

  // Copy CSS assets alongside compiled JS so webpack can inline them as strings.
  for (const relCss of ["launcher/launcher.css", "popup/popup.css"]) {
    const srcCss = path.resolve(rootDir, "src", relCss);
    const dstCss = path.resolve(tmpBuildDir, relCss);
    fs.mkdirSync(path.dirname(dstCss), { recursive: true });
    fs.copyFileSync(srcCss, dstCss);
  }

  // Minify CSS whitespace slightly while keeping exact semantics.
  for (const relCss of ["launcher/launcher.css", "popup/popup.css"]) {
    const dstCss = path.resolve(tmpBuildDir, relCss);
    const raw = fs.readFileSync(dstCss, "utf8");
    const compact = raw
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\s+/g, " ")
      .replace(/\s*([{}:;,>~])\s*/g, "$1")
      .replace(/;}/g, "}")
      .trim();
    fs.writeFileSync(dstCss, compact, "utf8");
  }

  // 2. Emit public TypeScript declarations into dist/.
  execFileSync(tscBin, ["-p", path.resolve(rootDir, "tsconfig.build.json")], {
    cwd: rootDir,
    stdio: "inherit",
  });

  // Remove internal css.d.ts from published dist declarations.
  fs.rmSync(path.resolve(distDir, "css.d.ts"), { force: true });
  fs.rmSync(path.resolve(distDir, "css.d.ts.map"), { force: true });

  const shared = {
    mode: "production",
    entry: path.resolve(tmpBuildDir, "index.js"),
    devtool: "source-map",
    target: ["web", "es2020"],
    resolve: {
      extensions: [".js"],
    },
    module: {
      rules: [
        {
          test: /\.js$/,
          resolve: {
            fullySpecified: false,
          },
        },
        {
          test: /\.css$/,
          type: "asset/source",
        },
      ],
    },
    optimization: {
      minimize: true,
    },
  };

  // 3. Standalone CDN IIFE bundle (sets window.ChatbotNg directly to the class).
  await runWebpack({
    ...shared,
    output: {
      path: distDir,
      filename: "widget.js",
      iife: true,
      clean: false,
    },
  });

  // 4. Native ES Module bundle (named + default exports).
  await runWebpack({
    ...shared,
    experiments: {
      outputModule: true,
    },
    output: {
      path: distDir,
      filename: "widget.esm.js",
      module: true,
      library: {
        type: "module",
      },
      clean: false,
    },
  });

  // 5. CommonJS bundle for Node/legacy bundlers.
  await runWebpack({
    ...shared,
    output: {
      path: distDir,
      filename: "widget.cjs",
      library: {
        type: "commonjs2",
      },
      clean: false,
    },
  });

  // Clean temporary compiled directory.
  fs.rmSync(tmpBuildDir, { recursive: true, force: true });

  console.log("\nChatbotNg build artifacts:");
  for (const file of ["widget.js", "widget.esm.js", "widget.cjs"]) {
    const full = path.resolve(distDir, file);
    const buf = fs.readFileSync(full);
    const gzip = zlib.gzipSync(buf);
    console.log(
      `  dist/${file.padEnd(15)} ${formatSize(buf.length).padStart(9)}  (gzip: ${formatSize(gzip.length)})`
    );
  }
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
