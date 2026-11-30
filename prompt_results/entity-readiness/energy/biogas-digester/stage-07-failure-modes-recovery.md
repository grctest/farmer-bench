# Stage 07 — Failure modes and recovery — Biogas digester

Gate classification: **Fully functional**.

## Claim under audit

Enumerate insufficient herd, insufficient cash, duplicate build/settlement, forged payment and blocked digestate application; verify specific non-destructive recoverable rejections.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `build_digester`, `settle_biogas_revenue`, `apply_digestate` |
| Registration + availability predicate | guards handler-side and state-derived |
| Handler | `SCALE_NOT_MET`+`buy_livestock` (:913-923); `PRECONDITION_FAILED` power (:925-935); `ALREADY_BUILT` (:937-939); `INSUFFICIENT_FUNDS` (:941-951); `ALREADY_SETTLED` (:1012-1014); digestate `NO_DIGESTATE_INPUT`+`settle_biogas_revenue` (:1129-1135), `ALREADY_APPLIED` (:1110-1123), `FIELD_IS_ENERGY_SITE` (:1107-1109) |
| Engine mutation | each rejection returns unchanged state, no ledger row |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | year stamps and inventory qty guarded |
| Observation / alert | specific codes + enabling tools |
| Ledger / NAV settlement | no posting on rejection; no mint |
| Exact source symbols | `diversified-enterprises.ts:908-996,999-1014,1092-1135` |
| Evidence class | source-verified |

## Evidence matrix

| # | Failure mode | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | insufficient herd | :913-923 | source-verified | PASS |
| 2 | insufficient cash | :941-951 | source-verified | PASS |
| 3 | duplicate build/settlement | :937-939,1012-1014 | source-verified | PASS |
| 4 | forged payment | no amount argument at tool | source-verified | PASS |
| 5 | blocked digestate application | :1107-1135 | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Digester rejections are specific, non-destructive and recoverable. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. Only a Low decommission-liability scope note remains; no High or Critical finding is open. Post-remediation context: Decommission discharge — `retire_enterprise` target:energy from `diversified-enterprises.ts`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
