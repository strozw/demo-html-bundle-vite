import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { htmlSizeChecker } from "./html-size-checker";

vi.mock("node:fs");
vi.mock("node:path");

const mockFs = vi.mocked(fs);
const mockPath = vi.mocked(path);

describe("htmlSizeChecker", () => {
  const mockConsoleLog = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    console.log = mockConsoleLog;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should return a plugin with correct name", () => {
    const plugin = htmlSizeChecker();
    expect(plugin.name).toBe("html-size-checker");
  });

  it("should use default limit of 8KB when no limit is provided", () => {
    const plugin = htmlSizeChecker();
    expect(plugin.name).toBe("html-size-checker");
  });

  it("should use custom limit when provided", () => {
    const plugin = htmlSizeChecker(16);
    expect(plugin.name).toBe("html-size-checker");
  });

  describe("writeBundle", () => {
    const mockPlugin = htmlSizeChecker(8);
    const mockOptions = { dir: "test-dist" };
    const mockBundle = {};

    beforeEach(() => {
      mockPath.join.mockImplementation((...args) => args.join("/"));
      mockPath.relative.mockImplementation((from, to) =>
        to.replace(from + "/", ""),
      );
    });

    it("should return early if output directory does not exist", () => {
      mockFs.existsSync.mockReturnValue(false);

      mockPlugin.writeBundle?.(mockOptions, mockBundle);

      expect(mockFs.existsSync).toHaveBeenCalledWith("test-dist");
      expect(mockFs.readdirSync).not.toHaveBeenCalled();
    });

    it("should use 'dist' as default output directory when options.dir is not provided", () => {
      mockFs.existsSync.mockReturnValue(false);

      mockPlugin.writeBundle?.({}, mockBundle);

      expect(mockFs.existsSync).toHaveBeenCalledWith("dist");
    });

    it("should process HTML files and log success when within limit", () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readdirSync.mockReturnValue([
        "index.html",
        "about.html",
        "script.js",
      ] as any);
      mockFs.statSync.mockReturnValue({ size: 4096 } as any); // 4KB

      mockPlugin.writeBundle?.(mockOptions, mockBundle);

      expect(mockFs.readdirSync).toHaveBeenCalledWith("test-dist", {
        recursive: true,
      });
      expect(mockFs.statSync).toHaveBeenCalledTimes(2); // Only HTML files
      expect(mockConsoleLog).toHaveBeenCalledWith(
        "✓ index.html size: 4.00KB (within 8KB limit)",
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        "✓ about.html size: 4.00KB (within 8KB limit)",
      );
    });

    it("should throw error when HTML file exceeds limit", () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readdirSync.mockReturnValue(["large.html"] as any);
      mockFs.statSync.mockReturnValue({ size: 10240 } as any); // 10KB

      expect(() => {
        mockPlugin.writeBundle?.(mockOptions, mockBundle);
      }).toThrow(
        "Generated HTML file large.html size (10.00KB) exceeds the 8KB limit",
      );
    });

    it("should use custom limit in error message", () => {
      const customPlugin = htmlSizeChecker(5);
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readdirSync.mockReturnValue(["large.html"] as any);
      mockFs.statSync.mockReturnValue({ size: 6144 } as any); // 6KB

      expect(() => {
        customPlugin.writeBundle?.(mockOptions, mockBundle);
      }).toThrow(
        "Generated HTML file large.html size (6.00KB) exceeds the 5KB limit",
      );
    });

    it("should handle files exactly at the limit", () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readdirSync.mockReturnValue(["exact.html"] as any);
      mockFs.statSync.mockReturnValue({ size: 8192 } as any); // Exactly 8KB

      expect(() => {
        mockPlugin.writeBundle?.(mockOptions, mockBundle);
      }).toThrow(
        "Generated HTML file exact.html size (8.00KB) exceeds the 8KB limit",
      );
    });

    it("should filter out non-HTML files", () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readdirSync.mockReturnValue([
        "index.html",
        "style.css",
        "script.js",
        "README.md",
        "page.html",
      ] as any);
      mockFs.statSync.mockReturnValue({ size: 2048 } as any);

      mockPlugin.writeBundle?.(mockOptions, mockBundle);

      expect(mockFs.statSync).toHaveBeenCalledTimes(2); // Only HTML files
      expect(mockConsoleLog).toHaveBeenCalledWith(
        "✓ index.html size: 2.00KB (within 8KB limit)",
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        "✓ page.html size: 2.00KB (within 8KB limit)",
      );
    });

    it("should handle nested HTML files", () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readdirSync.mockReturnValue([
        "index.html",
        "admin/dashboard.html",
        "blog/post.html",
      ] as any);
      mockFs.statSync.mockReturnValue({ size: 3072 } as any);

      mockPlugin.writeBundle?.(mockOptions, mockBundle);

      expect(mockPath.join).toHaveBeenCalledWith("test-dist", "index.html");
      expect(mockPath.join).toHaveBeenCalledWith(
        "test-dist",
        "admin/dashboard.html",
      );
      expect(mockPath.join).toHaveBeenCalledWith("test-dist", "blog/post.html");
      expect(mockFs.statSync).toHaveBeenCalledTimes(3);
    });
  });
});

