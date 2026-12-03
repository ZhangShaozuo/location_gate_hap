import { deepStrictEqual, equal, match, doesNotMatch, throws } from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createLocationStub } from "../web/location-stub.mjs";
import { runStubChecks } from "../web/stub-checks.mjs";

for (const check of runStubChecks().checks) {
  test(check.title, () => deepStrictEqual(check.actual, check.expected));
}

test("定位桩拒绝超出范围或缺失的坐标", () => {
  for (const point of [
    { latitude: 91, longitude: 0 },
    { latitude: 0, longitude: -181 },
    { longitude: 120 },
  ]) {
    throws(() => createLocationStub(point), /有效的纬度和经度/);
  }
});

test("HAP 自带完整页面并限制外部请求", async () => {
  const page = await readFile(new URL("../entry/src/main/resources/rawfile/location_precision_lab.html", import.meta.url), "utf8");
  match(page, /Content-Security-Policy[^\n]+default-src 'none'/);
  match(page, /id="run-stub-checks"/);
  match(page, /<style>[^]*<\/style>/);
  match(page, /<script>[^]*<\/script>/);
  doesNotMatch(page, /<script[^>]*\bsrc=|<link[^>]*\bhref=|<a[^>]*\bhref="https?:\/\//i);

  const path = new URL("../entry/src/main/module.json5", import.meta.url);
  const { module } = JSON.parse(await readFile(path, "utf8"));
  equal(module.requestPermissions, undefined);
});
