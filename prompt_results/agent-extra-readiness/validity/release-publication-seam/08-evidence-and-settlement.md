# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that publication is gated by V1–V9 and sufficient dominance?

**What works [S/R].** The gate machinery is real: `validityReleaseReport` returns per-gate evidence strings naming failing gates and observed numbers (`gates.ts:250-259`, `:322-327`, `:398-406`), and `scripts/validity-gates.ts#runCollection:376-394` prints `missing` ids and a `publishable` boolean. Runtime probes show these artifacts exist and are readable.

**What is broken [S/R].** No published season report records them. `writeSeasonReport:292-299` writes a report with no validity field (stage 5), `collectSeasonEvidence` is unreachable (stage 4), and `RELEASE_COMMANDS` writes only step names/exit codes to `dist/release.json`. So an operator holding the season report sees leaderboards, costs and totals but cannot re-derive whether V1–V9 passed or how many dominance seeds were used. The seam is cosmetic: gate evidence exists in CLI stdout, not in the settlement artifact.

**Fix.** Persist `ValidityReleaseReport` (gate ids, pass, evidence strings), the dominance seed count and the baseline gate result into the season report and `dist/release.json`; make `writeSeasonReport` refuse a non-publishable decision.
