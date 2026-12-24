import { fireEvent, render, screen } from "@testing-library/preact";
import { epic, feature, label, story } from "allure-js-commons";
import { useLayoutEffect } from "preact/hooks";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { ErrorBoundary } from "@/components/ErrorBoundary";

vi.mock("@/stores", () => ({ useI18n: () => ({ t: (key: string) => key }) }));

const Broken = ({ message = "broken section" }: { message?: string }) => {
  throw new Error(message);
};

describe("components > ErrorBoundary", () => {
  beforeEach(async () => {
    await epic("coverage");
    await feature("ui-components");
    await story("ErrorBoundary");
    await label("coverage", "ui-components");
    // preact/debug reports handled errors again from a timer, keep them out of the test run.
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should render the children when nothing fails", () => {
    render(
      <ErrorBoundary name="report">
        <p>content</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText("content")).toBeInTheDocument();
    expect(screen.queryByTestId("section-error")).not.toBeInTheDocument();
  });

  it("should show the error in place of the broken part only", () => {
    render(
      <>
        <p>header</p>
        <ErrorBoundary name="report">
          <Broken />
        </ErrorBoundary>
      </>,
    );

    expect(screen.getByText("header")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Error: broken section");
    expect(console.error).toHaveBeenCalledWith('Failed to render "report":', expect.any(Error));
  });

  it("should catch errors thrown in layout effects", () => {
    const BrokenEffect = () => {
      useLayoutEffect(() => {
        throw new Error("broken effect");
      }, []);

      return <p>content</p>;
    };

    render(
      <ErrorBoundary name="report">
        <BrokenEffect />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Error: broken effect");
  });

  it("should render nothing for a broken silent part", () => {
    const { container } = render(
      <ErrorBoundary name="footer" silent>
        <Broken />
      </ErrorBoundary>,
    );

    expect(container).toBeEmptyDOMElement();
    expect(console.error).toHaveBeenCalledWith('Failed to render "footer":', expect.any(Error));
  });

  it("should render the children again only after the reset key changes", () => {
    const view = (resetKey: string, broken: boolean) => (
      <ErrorBoundary name="test result" resetKey={resetKey}>
        {broken ? <Broken /> : <p>content</p>}
      </ErrorBoundary>
    );
    const { rerender } = render(view("tr-1", true));

    rerender(view("tr-1", false));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    rerender(view("tr-2", false));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("should show the error of the new view when it is broken too", () => {
    const view = (id: string) => (
      <ErrorBoundary name="test result" resetKey={id}>
        <Broken message={id} />
      </ErrorBoundary>
    );
    const { rerender } = render(view("tr-1"));

    rerender(view("tr-2"));

    expect(screen.getByRole("alert")).toHaveTextContent("Error: tr-2");
  });

  it("should reload the report", () => {
    const reload = vi.fn();

    vi.stubGlobal("location", { ...window.location, reload });
    render(
      <ErrorBoundary name="report">
        <Broken />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByText("reloadReport"));
    vi.unstubAllGlobals();

    expect(reload).toHaveBeenCalledTimes(1);
  });
});
