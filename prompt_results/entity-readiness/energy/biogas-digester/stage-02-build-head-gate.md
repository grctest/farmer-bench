# Stage 02 — Build and head-count gate — Biogas digester

Gate classification: **Fully functional**.

## Claim under audit

Verify build refuses <100 head, charges 2,000,000¢ once, creates NAV-bearing structure, posts nothing on failure, rejects a second build specifically.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `build_digester` (`diversification.ts`), no caller amount argument |
| Registration + availability predicate | markets entry; handler-side gates |
| Handler | `buildDigester(state, clock)` (`diversified-enterprises.ts:908-996`) |
| Engine mutation | head gate :913-923 (`SCALE_NOT_MET`+`buy_livestock`); power gate :925-935; single-build :937-939 (`ALREADY_BUILT`); cash :941-951; capital `equipment↔cash` :952-955; structure resale 0.6 :973-983 |
| Scheduler / Night caller | none |
| Persisted state + invariants | `digesters` record + structure; bound `invariants-extra.ts:291` |
| Observation / alert | specific codes + enabling tools |
| Ledger / NAV settlement | one balanced capital posting; cash recomputed (:967-972) |
| Exact source symbols | `diversified-enterprises.ts#buildDigester:908-996` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | refuse <100 head | :913-923 | source-verified | PASS |
| 2 | charge 2,000,000¢ once | :940-955 | source-verified | PASS |
| 3 | NAV-bearing structure | :973-983 | source-verified | PASS |
| 4 | second build rejected | :937-939 | source-verified | PASS |
| 5 | failure posts nothing | early returns before :952 | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Build gate and capital posting are live and guarded. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. Only a Low decommission-liability scope note remains; no High or Critical finding is open. Post-remediation context: Decommission discharge — `retire_enterprise` target:energy from `diversified-enterprises.ts`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
