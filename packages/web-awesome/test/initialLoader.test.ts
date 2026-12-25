import { epic, feature, label, story } from "allure-js-commons";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { LARGE_REPORT_TESTS, STALLED_TIMEOUT_MS, createInitialLoader } from "@/initialLoader";
import { waitForI18next } from "@/stores/locale";

const MB = 1_000_000;

describe("initial loader", () => {
  let loader: ReturnType<typeof createInitialLoader>;

  const root = () => document.getElementById("allure-app-loader");
  const progressBar = () => document.querySelector<HTMLElement>('[role="progressbar"]')!;

  beforeEach(async () => {
    await epic("coverage");
    await feature("ui-components");
    await story("initial loader");
    await label("coverage", "ui-components");
    await waitForI18next;
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="allure-app-loader"></div>';
    loader = createInitialLoader();
    loader.start();
  });

  afterEach(() => {
    loader.remove();
    vi.useRealTimers();
  });

  it("should show how much of the test trees is loaded", () => {
    const onProgress = loader.showTreeProgress({ "env-1": 6 * MB, "env-2": 2 * MB, "env-3": 9 * MB }, [
      "env-1",
      "env-2",
    ]);

    onProgress("env-1", 1 * MB);
    onProgress("env-2", 1 * MB);
    onProgress("env-1", 3 * MB);

    expect(root()).toHaveTextContent("Loading test results… 4.0 of 8.0 MB");
    expect(progressBar()).toHaveAttribute("aria-valuenow", "50");
    expect(progressBar().hidden).toBe(false);
  });

  it("should never show more than the whole size", () => {
    loader.showTreeProgress({ default: 2 * MB }, ["default"])("default", 3 * MB);

    expect(root()).toHaveTextContent("2.0 of 2.0 MB");
    expect(progressBar()).toHaveAttribute("aria-valuenow", "100");
  });

  it.each([
    ["the report has no sizes", undefined],
    ["the size of one environment is missing", { other: 5 * MB }],
    ["the tree is small", { default: 1000 }],
  ])("should only show the text when %s", (_, sizes) => {
    loader.showTreeProgress(sizes as Record<string, number> | undefined, ["default"])("default", 500);

    expect(root()).toHaveTextContent(/^Loading test results…$/);
    expect(progressBar().hidden).toBe(true);
  });

  it("should offer to reload only when no data arrives for a while", () => {
    const onProgress = loader.showTreeProgress({ default: 8 * MB }, ["default"]);

    vi.advanceTimersByTime(STALLED_TIMEOUT_MS - 1);
    onProgress("default", MB);
    vi.advanceTimersByTime(STALLED_TIMEOUT_MS - 1);
    expect(root()).not.toHaveTextContent("No data has arrived");

    vi.advanceTimersByTime(1);
    expect(root()).toHaveTextContent("No data has arrived for a while");
    expect(document.querySelector("button")).toHaveTextContent("Reload");

    onProgress("default", 2 * MB);
    expect(root()).not.toHaveTextContent("No data has arrived");
  });

  it("should let a large report paint the message even in a hidden tab", async () => {
    vi.stubGlobal("requestAnimationFrame", vi.fn());
    let painted = false;
    const preparing = loader.showPreparing(LARGE_REPORT_TESTS * 20).then(() => {
      painted = true;
    });

    expect(root()).toHaveTextContent("Preparing 20,000 tests…");
    await Promise.resolve();
    expect(painted).toBe(false);

    await vi.advanceTimersByTimeAsync(100);
    await preparing;
    vi.unstubAllGlobals();
    expect(painted).toBe(true);
  });

  it("should not delay a small report or report it as stuck afterwards", async () => {
    await loader.showPreparing(1);

    expect(root()).toHaveTextContent("Preparing 1 test…");
    vi.advanceTimersByTime(STALLED_TIMEOUT_MS);
    expect(root()).not.toHaveTextContent("No data has arrived");
  });

  it("should remove the loader", () => {
    loader.remove();

    expect(root()).toBeNull();
  });
});
