# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## HNY-01 (High) — Apiary-only economics unproven
- Evidence class: source-verified absence / historical.
- File/symbol: `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY`.
- Why: Prices, surplus per hive, winter loss and treatment cost are calibrated (`calibrated-livestock.ts:375-459`), but no committed fixed-seed apiary-only 365-day run reconciles feed, treatment, extraction, storage and pollination-contract costs against honey revenue. Profitability for this persona is unproven.
- Exact fix: Commit a seed-42 apiary-only 365-day fixture and assert a positive NAV delta after all apiary costs; publish it in `lat.md/agent-readiness.md`.
- Positive regression: seeded apiary year ends with NAV above the opening apiary.
- Negative regression: an apiary with no harvest must end below opening NAV (costs without revenue).

## HNY-03 (Low) — Documented grade/standing alias gap is stale
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` (`:254`, `:269`).
- Why: The prompt notes say grade/standing status aliases are still absent, but `honey_grade` and `buyer_standing` are handled alongside `grade` and `standing`. This is documentation drift, not a code defect; no concrete missing alias was found.
- Exact fix: Update `lat.md/livestock.md` apiary section (and the prompt note) to record the present aliases; do not re-report HNY-03 as a code gap.
- Positive regression: `manage_bees action:honey_grade` and `action:buyer_standing` return the same data as `grade`/`standing`.
- Negative regression: an unknown alias still returns `VALIDATION_ERROR` (`registry-livestock-bees.ts:274`).

## HNY-L2 (Low) — `extraction` ignores caller `crewSize`/`hourlyWageCents`
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction` (`:1443-1459`).
- Why: Caller-supplied labour economics are ignored and reported in `ignoredArgs`; this is safe (no caller-controlled economics) but may surprise an agent.
- Exact fix: Document the ignored args in the tool description.
- Positive regression: passing `crewSize` returns `ignoredArgs: ['crewSize']` and unchanged labour quote.
- Negative regression: no caller value reaches the labour cost.
