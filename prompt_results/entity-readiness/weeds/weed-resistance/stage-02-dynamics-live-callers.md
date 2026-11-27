# Stage 2 — Dynamics and live callers — `weed-resistance`

`resistanceFactorAfterSpray` is live in two paths: standard `fieldMoaResistance` (agronomy.ts:323) and `realism_v1` zone spray (`spatial-nutrients-spray-health.ts:861`). `RESISTANCE_SAME_MODE_TRIP = 2` is live; `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` is live only in the zone path; the +0.05 tank-mix conflict increment has no caller that passes `true`.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `RESISTANCE_SAME_MODE_TRIP = 2` applied at streak ≥2 | source-verified | PASS | src/farmbench/engine/application-constraints.ts#RESISTANCE_SAME_MODE_TRIP:1421, :1448-1450 |
| `resistanceFactorAfterSpray` live in standard path | source-verified | PASS | src/farmbench/engine/agronomy.ts:318-328 |
| Live caller in `spatial-nutrients-spray-health.ts` | source-verified | PASS | src/farmbench/engine/spatial-nutrients-spray-health.ts:861-865 |
| Standard path hard-codes `underDosed:false`, `tankMixConflict:false` | source-verified | FINDING (High) | src/farmbench/engine/agronomy.ts:324, :326 |
| Zone path derives `underDosed` but hard-codes `tankMixConflict:false` | source-verified | FINDING (High) | src/farmbench/engine/spatial-nutrients-spray-health.ts:857-864 |
| `tankMixConflict:true` never passed in production | source-verified | FINDING (High) | grep over src/farmbench/**/*.ts: only false literals and advisory default |
| `tankMixIds` accepted by spray tool but never scored into resistance | source-verified | FINDING (High) | src/farmbench/tools/registry-work-orders.ts:1481-1491; grep `tankMixConflict` |
| `field.sprayApplications` bumped for under-dose but never read by `fieldMoaResistance` | source-verified | FINDING (High) | src/farmbench/engine/crop-operations.ts:736-763 vs agronomy.ts:287-335 |

## Full trace

- **Public tool/action + exact schema.** `spray_field` admits `tankMixIds`/`tank_mix_ids` and `rate_l_ac` (fallback JSON); `start_work_order` admits `operation:'weed'` for mechanical relief.
- **Registration and availability predicate.** Single registrations, M/A/E, no hidden prerequisite.
- **Handler.** `fieldMoaResistance` walks completed orders, builds streaks by `effectData.modeOfAction`, applies `resistanceFactorAfterSpray`, subtracts 0.1 per completed weed pass (agronomy.ts:294-309). Zone path applies the same helper with real `underDosed`.
- **Engine mutation.** `withRecordedSprayMode` stamps `modeOfAction` on the completed spray order (field-work-resistance.ts:26-58).
- **Scheduler/Night caller.** `runTick` keeps work orders; scouting and booking recompute resistance on demand. No separate resistance night pass.
- **Persisted state and invariants.** `workOrders` persist across years (scenario.ts:561 init only); no invariant on resistance bounds though helper clamps 0..1.
- **Observation/alert.** Scout publishes the recomputed factor.
- **Ledger/NAV settlement.** Efficacy degradation feeds `fieldPestQuality` (agronomy.ts:1059) → crop quality → lot value; no direct posting.
- **Exact source symbols.** application-constraints.ts:1421, :1424, :1432-1453; agronomy.ts#fieldMoaResistance:287-335, :323-327; spatial-nutrients-spray-health.ts#sprayOutcomeForCell:709, :857-865; field-work-resistance.ts:20-58; crop-operations.ts:736-763; tick.ts#runTick:80.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled PARTIAL. Repeatable PASS.

## Stage verdict

**Partially functional** — same-mode streaks and mechanical relief are wired; two advertised increments are dead in the default ruleset.
