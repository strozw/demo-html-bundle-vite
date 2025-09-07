import { type PluginOption } from "vite";
import * as fs from "node:fs";
import * as path from "node:path";

export function htmlSizeChecker(limitKB: number = 8): PluginOption {
  return {
    name: "html-size-checker",
    writeBundle(options, bundle) {
      const outputDir = options.dir || "dist";

      if (!fs.existsSync(outputDir)) {
        return;
      }

      const htmlFiles = fs
        .readdirSync(outputDir, { recursive: true })
        .filter((file) => typeof file === "string" && file.endsWith(".html"))
        .map((file) => path.join(outputDir, file as string));

      for (const htmlFile of htmlFiles) {
        const stats = fs.statSync(htmlFile);
        const sizeInKB = stats.size / 1024;

        if (sizeInKB >= limitKB) {
          throw new Error(
            `Generated HTML file ${path.relative(outputDir, htmlFile)} size (${sizeInKB.toFixed(2)}KB) exceeds the ${limitKB}KB limit`,
          );
        }

        console.log(
          `✓ ${path.relative(outputDir, htmlFile)} size: ${sizeInKB.toFixed(2)}KB (within ${limitKB}KB limit)`,
        );
      }
    },
  };
}
