# Stage 04 — Digestate byproduct — Biogas digester

Gate classification: **Fully functional**.

## Claim under audit

Verify `DIGESTATE_PRODUCT_ID`, 10 kg/head and 2¢/kg produce a real integer inventory lot and `applyDigestate` consumes it into soil once.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `apply_digestate` (`diversification.ts`), `settle_biogas_revenue` mints the lot |
| Registration + availability predicate | requires installed digester and positive lot (`NO_DIGESTATE_INPUT`+`settle_biogas_revenue`) |
| Handler | `settleBiogasRevenue` mints `DIGESTATE-<id>-<year>` lot (:1052-1074); `applyDigestate` consumes (:1092-1200) |
| Engine mutation | inventory debit + other_income credit at settlement (:1035-1051); fertilizer↔inventory at application (:1149-1168); soil N + residue update (:1169-1177) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | inventory quantity decremented via `consumeInventoryQuantity` (:1144-1148); `lastDigestateDay`/`lastDigestateYearIndex` (:1175-1176) |
| Observation / alert | `digestateLots` in status (:591-595); `ALREADY_APPLIED`, `FIELD_IS_ENERGY_SITE`, `UNKNOWN_FIELD` codes |
| Ledger / NAV settlement | two balanced postings; value prorated by consumed kg |
| Exact source symbols | `diversified-enterprises.ts:287-289,1016-1017,1052-1074,1092-1200`; `byproductSaleGate:298-322` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | product id `digestate` | :287 | source-verified | PASS |
| 2 | 10 kg/head, 2¢/kg | :288-289,1016-1017 | source-verified | PASS |
| 3 | real integer lot | :1065-1073 | source-verified | PASS |
| 4 | consumed into soil once | :1110-1123,1144-1177 | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. `byproductSaleGate` routes digestate to `apply_digestate` rather than a sale.

## Findings pinned to this stage

None.

## Stage verdict

Digestate is a real, caller-proof, once-applied byproduct. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. Only a Low decommission-liability scope note remains; no High or Critical finding is open. Post-remediation context: Decommission discharge — `retire_enterprise` target:energy from `diversified-enterprises.ts`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
