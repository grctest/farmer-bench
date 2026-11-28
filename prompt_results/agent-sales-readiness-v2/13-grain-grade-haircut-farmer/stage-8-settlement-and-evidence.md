# Stage 8 — Settlement and evidence

Design intent: a fixed-seed 365-day year must show grade value landing in cash/receivables/NAV.

Current source/artifact: every non-test `lat.md` doc + `README.md` fix the 365-day, four-phase clock. The published committed artifact `docs/reference/scripted-year-baseline.json` declares `days: 365`, `seeds: ["1","2","3"]`, and a `lensCounterfactuals` row for this lens: `{lens: "13-grain-grade-haircut-farmer", seed: "3", metric: "cash", deltaCents: 28940, pass: true}`. The reference-year gate in `scripts/check-reference-year.ts` enforces the published pass flags. Committed test `tests/unit/observation-completeness-sales.test.ts:53-73` additionally proves the observed quote is the engine quote.

Verdict: **value flow is real, not cosmetic.** Evidence is **committed-artifact**; no fresh `--seed 1` dispatcher probe was run in this re-audit, and the published counterfactual uses seed 3 (seed 1 is unprofitable per `CHANGELOG.md`). The mechanic's cash path is independently **source-verified** and **runtime-probed** at helper level (stages 3/5). [committed-artifact + source-verified]
