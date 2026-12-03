import { runStubChecks } from "../web/stub-checks.mjs";

const report = runStubChecks();
console.log(JSON.stringify(report, null, 2));
process.exitCode = report.passed === report.checks.length ? 0 : 1;
