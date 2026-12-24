import { Button, Text } from "@allurereport/web-components/core";

import { useI18n } from "@/stores";

import * as styles from "./styles.scss";

const describeError = (error: unknown) => {
  if (!(error instanceof Error)) {
    return String(error);
  }

  const title = `${error.name}: ${error.message}`;

  // Only some browsers start the stack with the error message.
  return error.stack?.startsWith(title) ? error.stack : [title, error.stack].filter(Boolean).join("\n");
};

export const SectionError = ({ error }: { error: unknown }) => {
  const { t } = useI18n("errors");

  return (
    <div className={styles["section-error"]} role="alert" data-testid="section-error">
      <Text type="paragraph" size="m" bold>
        {t("sectionFailed")}
      </Text>
      <Text type="paragraph" size="m">
        {t("sectionFailedHint")}
      </Text>
      <Button style="outline" size="m" text={t("reloadReport")} onClick={() => window.location.reload()} />
      <details className={styles["section-error-details"]}>
        <summary>{t("errorDetails")}</summary>
        <pre dir="ltr">{describeError(error)}</pre>
      </details>
    </div>
  );
};
