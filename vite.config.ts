import { defineConfig } from "vite";
import { ViteMinifyPlugin } from "vite-plugin-minify";
import { viteSingleFile } from "vite-plugin-singlefile";
import { htmlSizeChecker } from "./plugins/html-size-checker";

export default defineConfig({
  build: {
    outDir: "../build",
  },
  plugins: [viteSingleFile(), ViteMinifyPlugin(), htmlSizeChecker(0.1)],
  root: "./src",
});
