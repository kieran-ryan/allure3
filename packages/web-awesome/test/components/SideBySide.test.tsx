import { cleanup, render } from "@testing-library/preact";
import { epic, feature, story } from "allure-js-commons";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

vi.mock("split.js", () => ({ default: vi.fn(() => ({ destroy: vi.fn() })) }));

import SideBySide from "@/components/SideBySide";

const paneWidths = () => {
  const { container } = render(<SideBySide left={<div />} right={<div />} />);

  return [...container.querySelectorAll<HTMLElement>("[data-pane]")].map(({ style }) => style.width);
};

describe("SideBySide", () => {
  beforeEach(async () => {
    await epic("coverage");
    await feature("split-layout");
    await story("initial-width");
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("should render both panes at half of the width before Split starts", () => {
    expect(paneWidths()).toEqual(["calc(50% - 2px)", "calc(50% - 2px)"]);
  });

  it("should render both panes at the saved widths before Split starts", () => {
    localStorage.setItem("sideBySidePosition", JSON.stringify([30, 70]));

    expect(paneWidths()).toEqual(["calc(30% - 2px)", "calc(70% - 2px)"]);
  });
});
