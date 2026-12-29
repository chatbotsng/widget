import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Webpack configuration for bundling the compiled ChatbotNg output into the
 * standalone CDN IIFE bundle (`dist/widget.js`).
 *
 * Primary build entry: `npm run build` (`scripts/build.mjs`), which invokes
 * TypeScript 7 (`tsc`) followed by webpack for IIFE, ESM, and CJS outputs.
 */
export default {
  mode: "production",
  entry: path.resolve(__dirname, ".build/index.js"),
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
  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "widget.js",
    iife: true,
    clean: false,
  },
  optimization: {
    minimize: true,
  },
};
