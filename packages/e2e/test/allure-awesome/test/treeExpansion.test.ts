import { expect, test } from "@playwright/test";
import { epic, feature, label, Stage, Status, story } from "allure-js-commons";

import { TreePage } from "../../pageObjects/index.js";
import { type ReportBootstrap, bootstrapReport } from "../utils/index.js";

let bootstrap: ReportBootstrap;
let treePage: TreePage;

const makeResult = (name: string, suite: string, status: Status) => ({
  name,
  fullName: `sample.js#${name}`,
  status,
  stage: Stage.FINISHED,
  start: 1000,
  stop: 2000,
  labels: [{ name: "suite", value: suite }],
});

const testResults = [
  makeResult("valid login", "Login", Status.PASSED),
  makeResult("expired password", "Login", Status.FAILED),
  makeResult("pay by card", "Checkout", Status.BROKEN),
  makeResult("find by name", "Search", Status.PASSED),
];

test.beforeEach(async ({ browserName, page }) => {
  await label("env", browserName);
  await epic("coverage");
  await feature("report-config");
  await story("treeExpansion");
  await label("coverage", "report-config");
  treePage = new TreePage(page);
});

test.afterEach(async () => {
  await bootstrap?.shutdown?.();
});

for (const { treeExpansion, leaves } of [
  { treeExpansion: undefined, leaves: 3 },
  { treeExpansion: "collapsed" as const, leaves: 0 },
  { treeExpansion: "expanded" as const, leaves: 4 },
]) {
  test(`opens the test tree with treeExpansion ${treeExpansion ?? "omitted"}`, async ({ page }) => {
    bootstrap = await bootstrapReport(
      { reportConfig: { name: "Sample allure report", appendHistory: false }, testResults },
      { groupBy: ["suite"], treeExpansion },
    );
    await page.goto(bootstrap.url);

    await expect(page.getByText("Search", { exact: true })).toBeVisible();
    await expect(treePage.leafLocator).toHaveCount(leaves);
  });
}

test("keeps a suite the reader opened after a reload", async ({ page }) => {
  bootstrap = await bootstrapReport(
    { reportConfig: { name: "Sample allure report", appendHistory: false }, testResults },
    { groupBy: ["suite"], treeExpansion: "collapsed" },
  );
  await page.goto(bootstrap.url);
  await expect(treePage.leafLocator).toHaveCount(0);

  await page.getByText("Login", { exact: true }).click();
  await expect(treePage.leafLocator).toHaveCount(2);

  await page.reload();
  await expect(treePage.leafLocator).toHaveCount(2);
});
