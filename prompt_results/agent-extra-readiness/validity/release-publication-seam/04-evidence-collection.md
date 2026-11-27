# Stage 4 — Evidence collection

Trace collecting season evidence; does it include V1–V9 status and dominance seeds?

**What works [S].** `src/farmbench/season/reports.ts#collectSeasonEvidence:268-289` gathers archive checks, exploit suite evidence and dominance evidence, with a `pass` boolean combining all three. `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:114-142` auto-fills V6 (exploits), V7 (dominance) and V9 (measured tool boundary) from live harnesses, matching `lat.md/validity-evidence#Automated evidence assembly:53-55`.

**What is broken [S/R].** `collectSeasonEvidence` has **no production caller** (only `tests/unit/season/orchestration-report.test.ts:155`). Its result is not a `ValidityEvidence` object and contains no V1–V9 status — it is a separate `SeasonValidityEvidence` shape (`reports.ts:255-260`). `SeasonReport` (`:48-63`) has no validity section at all. Runtime probes: `validity:gates --self-check` and `--collect` both emitted `missing V1,V2,V3,V4,V5,V8`, so the automated collector never produces a complete gate set. No season evidence is attached to a report.

**Fix.** Replace `collectSeasonEvidence` with a call to `collectAutomatedValidityEvidence` + `validityReleaseReport` (with externally supplied V1–V5/V8), and store the resulting report on `SeasonReport`.
