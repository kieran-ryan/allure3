import { copyToClipboard } from "@allurereport/web-commons";
import type { FunctionalComponent } from "preact";
import { useEffect, useState } from "preact/hooks";

import { IconButton } from "../Button";
import { allureIcons } from "../SvgIcon";
import { TooltipWrapper } from "../Tooltip";
import type { AttachmentProps } from "./model";

export type AttachmentCopyButtonProps = {
  text: string;
  className?: string;
  i18n?: AttachmentProps["i18n"];
};

export const AttachmentCopyButton: FunctionalComponent<AttachmentCopyButtonProps> = ({ text, className, i18n }) => {
  const copyLabel = i18n?.("clipboard") ?? "Copy to clipboard";
  const copiedLabel = i18n?.("clipboardSuccess") ?? "Successfully copied";
  const copyErrorLabel =
    i18n?.("clipboardError") ??
    "Can not copy value to clipboard. Seems like this feature is not supported for your browser";
  const [copyTooltip, setCopyTooltip] = useState(copyLabel);

  useEffect(() => {
    setCopyTooltip(copyLabel);
  }, [copyLabel, text]);

  if (!text) {
    return null;
  }

  return (
    <div
      className={className}
      role="presentation"
      onClick={(e: MouseEvent) => e.stopPropagation()}
      onKeyDown={(e: KeyboardEvent) => e.stopPropagation()}
      onMouseLeave={() => setCopyTooltip(copyLabel)}
    >
      <TooltipWrapper tooltipText={copyTooltip}>
        <IconButton
          style="ghost"
          size="s"
          iconSize="s"
          icon={allureIcons.lineGeneralCopy3}
          onClick={async () => {
            setCopyTooltip((await copyToClipboard(text)) ? copiedLabel : copyErrorLabel);
          }}
        />
      </TooltipWrapper>
    </div>
  );
};
