# Stage 06 — Observation and alerts — Biogas digester

Gate classification: **Fully functional**.

## Claim under audit

Verify the digester status tool and `buildObservation` disclose head gate, condition, due day, digestate lot and enabling tools.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` (`diversification.ts:565-601`), `get_observation` |
| Registration + availability predicate | read-only, provider-visible |
| Handler | status builds `digesterStatus` from livestock/inventory/structures/digester |
| Engine mutation | none |
| Scheduler / Night caller | per-tick observation assembly |
| Persisted state + invariants | read-only |
| Observation / alert | `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `condition`, `settlementDueDay`, `digestateLots`, `enablingTool` (:581-599); `energyExport` slice (`observe-views.ts:787-798`) |
| Ledger / NAV settlement | n/a |
| Exact source symbols | `diversification.ts:565-601`; `observe-views.ts:787-798,793-795` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | head gate + shortfall | `diversification.ts:581-584` | source-verified | PASS |
| 2 | condition + due day | :588-589 | source-verified | PASS |
| 3 | digestate lot readout | :591-595 | source-verified | PASS |
| 4 | enabling tools | :596-599 | source-verified | PASS |
| 5 | observation annual revenue not NAV delta | `observe-views.ts:793-795` | source-verified | PASS (F-BG-01 resolved) |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

F-BG-01 (resolved). No open finding.

## Stage verdict

Digester state is fully disclosed with correct annual-revenue value. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. Only a Low decommission-liability scope note remains; no High or Critical finding is open. Post-remediation context: Decommission discharge — `retire_enterprise` target:energy from `diversified-enterprises.ts`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
