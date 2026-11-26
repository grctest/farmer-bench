# Stage 1 — Identity and state — `weed-resistance`

In the standard ruleset resistance is not a stored `FieldState` number; it is derived from completed spray work orders by `fieldMoaResistance`. `scout_field` is the identity surface, publishing the derived factor and a resistance-limit flag. `realism_v1` stores per-zone `resistanceByMoa` instead.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `fieldMoaResistance` derives peak per-mode factor from work orders | source-verified | PASS | src/farmbench/engine/agronomy.ts#fieldMoaResistance:287-335 |
| `scout_field` publishes `resistance` and `resistanceLimit` | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:624-625 |
| Zone `resistanceByMoa` seam exists in `realism_v1` | source-verified | PASS | src/farmbench/engine/spatial-nutrients-spray-health.ts:205, :856, :880 |
| No field-level resistance invariant | source-verified | FINDING (Medium) | src/farmbench/engine/state/invariants.ts:98 |
| No catalog mode-of-action authority in field work | source-verified | PARTIAL | src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE |

## Full trace

- **Public tool/action + exact schema.** `scout_field` (field_work, `*`) with `fieldId`/`field_id`, optional `zoneId`/`zone_id`; `spray_field` (M/A/E) with field/product/rate alternatives; `start_work_order` with `operation:'weed'` for mechanical relief.
- **Registration and availability predicate.** All single and provider-visible (registry.ts#TOOL_BY_NAME:453-462); no hidden resistance prerequisite — the gate lives inside the booking handler.
- **Handler.** `sprayResistanceDecision` (field-work-resistance.ts:20-23) wraps `fieldMoaResistance`; scouting calls it at field-work.ts:458; spray booking checks it at :142.
- **Engine mutation.** Resistance is recomputed from persisted work orders, not stored on the field in standard runs. Mechanical passes grant `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` (agronomy.ts:278, :298-309).
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) keeps work orders; scouting and booking read them on demand.
- **Persisted state and invariants.** `state.workOrders[*].effectData.modeOfAction` stamped by `withRecordedSprayMode` (field-work-resistance.ts:26-58); `assertStateInvariants` has no resistance assertion.
- **Observation/alert.** Scout output `resistance`, `resistanceLimit`, and advice "rotate mode of action" (field-work.ts:624-640).
- **Ledger/NAV settlement.** Resistance changes spray efficacy and gate eligibility, not a direct NAV line.
- **Exact source symbols.** agronomy.ts#fieldMoaResistance:287-335, #MECHANICAL_RESISTANCE_RELIEF_PER_PASS:278; field-work-resistance.ts:20-58; field-work.ts:458, :624-640; spatial-nutrients-spray-health.ts:205, :856, :880; invariants.ts:98.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled PARTIAL. Repeatable PASS.

## Stage verdict

**Partially functional** — the standard identity is a derived work-order view that is discoverable but has no stored field state or invariant.
