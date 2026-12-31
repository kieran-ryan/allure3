import { loadFromLocalStorage, writeLocalStorage } from "@allurereport/web-commons";
import type { JSX } from "preact";
import { useEffect, useMemo, useRef } from "preact/hooks";
import Split from "split.js";

import { activePane, focusTestResultPane, focusTreePane } from "@/stores/keyboard";

import * as styles from "./styles.scss";

const GUTTER_SIZE = 4;

const loadSizes = () => loadFromLocalStorage("sideBySidePosition", [50, 50]);
// the same width as Split sets
const paneStyle = (size: number) => ({ width: `calc(${size}% - ${GUTTER_SIZE / 2}px)` });

const SideBySide = ({ left, right }: { left: JSX.Element; right: JSX.Element }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const leftContent = useMemo(() => left, [left]);
  const rightContent = useMemo(() => right, [right]);

  // without the initial width, a large tree is laid out twice: before and after Split sets the sizes
  const initialSizes = useMemo(loadSizes, []);

  useEffect(() => {
    const splitter = Split([`.${styles["side-left"]}`, `.${styles["side-right"]}`], {
      sizes: initialSizes,
      gutterSize: GUTTER_SIZE,
      gutter: (): HTMLElement => {
        const gutter = document.createElement("div");
        gutter.className = `${styles.gutter}`;
        gutter.addEventListener("dblclick", () => {
          const currentSizes = splitter.getSizes();
          if (JSON.stringify(currentSizes) === "[50,50]") {
            splitter.setSizes([30, 70]);
            writeLocalStorage("sideBySidePosition", JSON.stringify([30, 70]));
            return;
          }
          splitter.setSizes([50, 50]);
          writeLocalStorage("sideBySidePosition", JSON.stringify([50, 50]));
        });
        return gutter;
      },
      onDragEnd: () => {
        const newSizes = splitter.getSizes();
        writeLocalStorage("sideBySidePosition", JSON.stringify(newSizes));
      },
    });

    return () => {
      splitter.destroy();
    };
  }, [initialSizes]);

  const pane = activePane.value;

  return (
    <div class={styles.side} ref={containerRef}>
      <div
        class={styles["side-left"]}
        style={paneStyle(initialSizes[0])}
        data-pane="tree"
        data-pane-active={pane === "tree" ? "true" : undefined}
        onMouseDown={() => focusTreePane()}
      >
        {leftContent}
      </div>
      <div
        class={styles["side-right"]}
        style={paneStyle(initialSizes[1])}
        data-pane="testResult"
        data-pane-active={pane === "testResult" ? "true" : undefined}
        onMouseDown={() => focusTestResultPane()}
      >
        {rightContent}
      </div>
    </div>
  );
};

export default SideBySide;
