import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/preact";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { MarkdownPreview } from "./MarkdownPreview";

const IFRAME_DEFAULT_HEIGHT = 150;

const setContentHeight = (iframe: HTMLIFrameElement, contentHeight: number) => {
  const { body, documentElement } = iframe.contentDocument!;

  body.getBoundingClientRect = () => ({ height: contentHeight }) as DOMRect;
  // Browsers never report a root scrollHeight below the height of the iframe viewport.
  Object.defineProperty(documentElement, "scrollHeight", {
    configurable: true,
    value: Math.max(contentHeight, IFRAME_DEFAULT_HEIGHT),
  });
};

const stubResizeObserver = () => {
  const active = new Set<() => void>();

  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe = () => active.add(this.callback);
      disconnect = () => active.delete(this.callback);
    },
  );

  return { active, notify: () => active.forEach((callback) => callback()) };
};

const loadPreview = async (contentHeight: number) => {
  render(<MarkdownPreview attachment={{ text: "Hello from a **markdown** attachment" }} />);

  const iframe = (await screen.findByTitle("Markdown attachment")) as HTMLIFrameElement;

  Object.defineProperty(iframe, "contentDocument", { value: document.implementation.createHTMLDocument() });
  setContentHeight(iframe, contentHeight);
  fireEvent.load(iframe);

  return iframe;
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("MarkdownPreview", () => {
  it("shrinks the iframe below its default height for short content", async () => {
    const iframe = await loadPreview(36);

    await waitFor(() => expect(iframe.getAttribute("height")).toBe("36"));
  });

  it("lets short content grow up to the default height when it wraps, and stops after unmount", async () => {
    const observer = stubResizeObserver();
    const iframe = await loadPreview(76);

    setContentHeight(iframe, 116);
    observer.notify();
    await waitFor(() => expect(iframe.getAttribute("height")).toBe("116"));

    setContentHeight(iframe, 400);
    observer.notify();
    await waitFor(() => expect(iframe.getAttribute("height")).toBe("150"));

    cleanup();
    expect(observer.active.size).toBe(0);
  });

  it("keeps the loaded height of long content when it wraps", async () => {
    const observer = stubResizeObserver();
    const iframe = await loadPreview(640);

    await waitFor(() => expect(iframe.getAttribute("height")).toBe("640"));
    setContentHeight(iframe, 900);
    observer.notify();
    // Let any height update render before checking that there was none.
    await new Promise((resolve) => setTimeout(resolve));
    expect(iframe.getAttribute("height")).toBe("640");
  });
});
