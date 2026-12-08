# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## HNY-01 (High) — Apiary-only economics unproven
- Evidence class: source-verified absence / historical.
- File/symbol: `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY`.
- Why: Prices, surplus per hive, winter loss and treatment cost are calibrated (`calibrated-livestock.ts:375-459`), but no committed fixed-seed apiary-only 365-day run reconciles feed, treatment, extraction, storage and pollination-contract costs against honey revenue. Profitability for this persona is unproven.
- Exact fix: Commit a seed-42 apiary-only 365-day fixture and assert a positive NAV delta after all apiary costs; publish it in `lat.md/agent-readiness.md`.
- Positive regression: seeded apiary year ends with NAV above the opening apiary.
- Negative regression: an apiary with no harvest must end below opening NAV (costs without revenue).
- Re-verified: `CALIBRATED_APIARY` is at `src/farmbench/engine/calibrated-livestock.ts:375-459`; no committed apiary-only 365-day margin artifact exists in the repo (source-verified absence / needs-runtime).
- Fix assessment: Needs improvement. `lat.md/agent-readiness.md` does not exist in the current tree; publish the fixture in an existing doc (e.g. `lat.md/validity-evidence.md`) and keep the assertion in the test suite. This stays Needs-runtime: source arithmetic cannot prove a positive margin.

## HNY-03 (Low) — Documented grade/standing alias gap is stale
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` (`:254`, `:269`).
- Why: The prompt notes say grade/standing status aliases are still absent, but `honey_grade` and `buyer_standing` are handled alongside `grade` and `standing`. This is documentation drift, not a code defect; no concrete missing alias was found.
- Exact fix: Update `lat.md/livestock.md` apiary section (and the prompt note) to record the present aliases; do not re-report HNY-03 as a code gap.
- Positive regression: `manage_bees action:honey_grade` and `action:buyer_standing` return the same data as `grade`/`standing`.
- Negative regression: an unknown alias still returns `VALIDATION_ERROR` (`registry-livestock-bees.ts:274`).
- Re-verified: `registry-livestock-bees.ts:253-254` dispatches `grade || honey_grade`; `:269-270` dispatches `standing || buyer_standing`; the unknown-action rejection is `:272-274` (source-verified).
- Fix assessment: Valid; the prompt note is the stale artifact, so update it together with `lat.md/livestock.md`.

## HNY-L2 (Low) — `extraction` ignores caller `crewSize`/`hourlyWageCents`
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction` (`:1443-1459`).
- Why: Caller-supplied labour economics are ignored and reported in `ignoredArgs`; this is safe (no caller-controlled economics) but may surprise an agent.
- Exact fix: Document the ignored args in the tool description.
- Positive regression: passing `crewSize` returns `ignoredArgs: ['crewSize']` and unchanged labour quote.
- Negative regression: no caller value reaches the labour cost.
- Re-verified: `registry-livestock-bees-actions.ts:1443-1459` filters `crewSize`/`hourlyWageCents` into `ignoredArgs` and derives labour from `apiaryExtractionLabour` (source-verified).
- Fix assessment: Valid but low value; the envelope already exposes `ignoredArgs`, so documenting it in the description is sufficient. Do not start honouring the caller values - that would make labour economics caller-controlled.

---

## New findings (enhancement pass)

## NEW-01 (Low, source-verified) - Harvest grades and holds the new lot from colonies that contributed no honey
- File/symbol: `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` (`harvestedEntries` `:233-236`; grade/hold use `:265-292`).
- Why: `harvestedEntries` keeps every non-rented colony with `population > 0`, even when `honeyKg === 0`. Their harvest grade and storage quality enter `lotGradeCandidates`/`lotGradeMultiplier` (so one empty colony with poor storage downgrades the whole lot) and their `honeyWithdrawalUntilTick` enters `lotHoldTick` (so the new lot is born on a withdrawal hold that the pre-harvest check at `:101-105` deliberately skipped for zero-honey colonies). The honey actually harvested comes only from colonies with honey.
- Fix: filter `harvestedEntries` on `honeyKg > 0` (or compute grade/hold from the colonies that contributed to `harvestedKg`), keeping the `lastHoneyHarvest` stamp for all entries.
- Positive regression: one full colony plus one empty colony under treatment -> lot grade and hold come from the full colony only.
- Negative regression: a colony that does contribute honey still sets the lot hold and worst grade.

---

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| HNY-01 | Needs-runtime | Economics cannot be settled from source; severity kept High; fix's doc target `lat.md/agent-readiness.md` does not exist |
| HNY-03 | Confirmed | Aliases present at `registry-livestock-bees.ts:253-254,269-270`; documentation drift only |
| HNY-L2 | Confirmed | `registry-livestock-bees-actions.ts:1443-1459` echoes `ignoredArgs`, derives labour from state |
| NEW-01 | New | Harvest lot grade/hold includes zero-honey colonies |

Verdict: unchanged - Partially functional; economic result Not verifiable.
