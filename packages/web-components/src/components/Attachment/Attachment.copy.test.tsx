import type { AttachmentTestStepResult } from "@allurereport/core-api";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { Attachment } from "./Attachment";

const { fetchAttachment } = vi.hoisted(() => ({ fetchAttachment: vi.fn() }));

vi.mock("@allurereport/web-commons", async (importOriginal) => ({
  ...(await importOriginal()),
  fetchAttachment,
}));
vi.mock("./mermaid", () => ({ renderMermaid: vi.fn().mockResolvedValue("<svg></svg>") }));

const item = (contentType: string): AttachmentTestStepResult => ({
  type: "attachment",
  link: {
    id: "attachment",
    contentType,
    ext: ".txt",
    name: "attachment",
    originalFileName: "attachment.txt",
    used: true,
    missed: false,
  },
});
const i18n = { controls: (key: string) => `t:${key}`, imageDiff: (key: string) => key };
const originalClipboard = navigator.clipboard;
const writeText = vi.fn();

beforeEach(() => {
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard });
});

describe("Attachment preview copy button", () => {
  it.each([
    ["text/markdown", "# Title\n\nSome **bold** text", "markdown-attachment-preview"],
    ["text/html", "<h1>Title</h1>", "html-attachment-preview"],
    ["application/vnd.allure.diagrams.mermaid", "flowchart LR\nA --> B", "mermaid-attachment-preview"],
  ])("copies the raw source of a %s preview", async (contentType, text, previewTestId) => {
    fetchAttachment.mockResolvedValue({ text });
    render(<Attachment item={item(contentType)} previewable i18n={i18n} />);
    await screen.findByTestId(previewTestId);

    // The source pane keeps its own copy button, but it is hidden while the preview is shown.
    const button = screen.getByRole("button");
    fireEvent.mouseEnter(button.parentElement!.parentElement!);
    await screen.findByText("t:clipboard");
    fireEvent.click(button);

    await screen.findByText("t:clipboardSuccess");
    expect(writeText.mock.calls).toEqual([[text]]);
  });

  it("shows only the source copy button when the preview is off", async () => {
    fetchAttachment.mockResolvedValue({ text: "# Title" });
    render(<Attachment item={item("text/markdown")} previewable={false} i18n={i18n} />);
    const source = await screen.findByTestId("code-attachment-content");

    expect(source.parentElement!.contains(screen.getByRole("button"))).toBe(true);
  });

  it("does not offer to copy an empty attachment", async () => {
    fetchAttachment.mockResolvedValue({ text: "" });
    render(<Attachment item={item("text/markdown")} previewable i18n={i18n} />);

    await waitFor(() => expect(screen.getByTestId("code-attachment-content")).toBeTruthy());
    expect(screen.queryByRole("button", { hidden: true })).toBeNull();
  });
});
