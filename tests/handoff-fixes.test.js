// Small fixes from the S4 handoff review: the findings PDF's file name (B-32).
import { test } from "node:test";
import assert from "node:assert/strict";
import { findingsFileName } from "../src/pages/Hazard/formatFindings.js";

test("FIND-01 the PDF file name uses the officer's local date, not UTC (B-32)", () => {
    // 9:30 pm on 18 Nov in the test machine's own time zone: UTC may already be the 19th
    const evening = new Date(2026, 10, 18, 21, 30);
    assert.equal(findingsFileName(evening), "hazard-findings-2026-11-18.pdf");
    assert.equal(findingsFileName(new Date(2026, 0, 5, 0, 1)), "hazard-findings-2026-01-05.pdf");
});
