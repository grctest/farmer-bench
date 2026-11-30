# Stage 03 — Flat revenue and settlement — Biogas digester

Gate classification: **Fully functional**.

## Claim under audit

Verify 1,000,000¢ flat paid once per year, specific duplicate rejection, no caller amount.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_biogas_revenue` (`diversification.ts`), no payment-amount argument |
| Registration + availability predicate | markets entry; requires installed digester (`PRECONDITION_FAILED`+`build_digester`) |
| Handler | `settleBiogasRevenue` (`diversified-enterprises.ts:999-1089`) |
| Engine mutation | cash/other_income posting `digester.annualRevenueCents` (:1018-1034); year stamp (:1082-1085) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | `lastSettledYearIndex`; second same-year call `ALREADY_SETTLED` (:1012-1014) |
| Observation / alert | `settlementDueDay = 365`, `lastSettledYearIndex`, enabling tool (:589-599) |
| Ledger / NAV settlement | one balanced posting/year; cash recomputed (:1076-1079) |
| Exact source symbols | `diversified-enterprises.ts:999-1089`; `diversification.ts:565-601` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | flat 1,000,000¢ | `diversified-enterprises.ts:1026-1031` | source-verified | PASS |
| 2 | once per year | :1012-1014,1082-1085 | source-verified | PASS |
| 3 | duplicate rejected specifically | :1012-1014 | source-verified | PASS |
| 4 | no caller amount | tool takes no amount argument | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Flat biogas revenue settles once and is caller-proof. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. Only a Low decommission-liability scope note remains; no High or Critical finding is open. Post-remediation context: Decommission discharge — `retire_enterprise` target:energy from `diversified-enterprises.ts`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
