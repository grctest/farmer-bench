# Stage 8 — Setbacks and environmental gates

Scope: `fieldWaterSetbackCheck` is consumed at settlement; `fieldWaterBudgetView` is
correctly classified (live reader vs orphan); a reader that never gates is a finding.

## Evidence matrix

| Check | Exact source | Live caller | Evidence | Pass |
|---|---|---|---|---|
| Well setback `<30 m & >15 mm` | `water-rights.ts#fieldWaterSetbackCheck` (line 1456) | `applyIrrigateCompletion` line 1876; `field-work-irrigation-gates.ts` line 79 | source-verified | yes |
| Water setback `<10 m & >20 mm` | same | same | source-verified | yes |
| House setback `<15 m & >25 mm` | same | same | source-verified | yes |
| Efficacy 0.7 on breach | same: `efficacyFactor: breach ? 0.7 : 1` | `applyIrrigateCompletion`: `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor` | source-verified | yes |
| Setback distances bounded | `boundedFieldSetback` clamps 0..1000 (`MAX_FIELD_SETBACK_M`) | `withFieldSetbacks` | source-verified | yes |
| Bounded producer feeds acquisition/settlement | `fieldSetbackDistancesFromFeatures` → `withFieldSetbacks` | `set_field_setbacks` tool | source-verified | yes |
| Repeat breaches escalate | `assertIrrigationOrderGates`: 4th+ breach → `community_complaint` violation | order gate | source-verified | yes |
| `fieldWaterBudgetView` is a live reader | `water-rights.ts` line 2173 | `tools/registry/observability.ts:670` (`get_field_status`) | source-verified | live (not an orphan) |
| `fieldWaterBudgetView` writes nothing | pure function on state copy | — | source-verified | yes |
| `waterSetbackGate` (community) | `engine/community.ts` | `community` tool entries | source-verified | checked |

## Full trace

- **Exposed:** `set_field_setbacks` (`tools/registry/water.ts` line 603, order 105.2,
  phase `M/A/E`) records the bounded distance tuple; `get_field_status` (observability)
  projects `fieldWaterBudgetView`.
- **Reachable:** `set_field_setbacks` is prerequisite-free. It defaults omitted distances
  from the parcel catalog and echoes caller-supplied numeric overrides in `ignoredArgs`
  (the catalog is authoritative).
- **Executed:** `applyIrrigateCompletion` calls `fieldWaterSetbackCheck` with the
  persisted field distances and `appliedMm`; a breach multiplies effective depth by 0.7
  and the order gate records a `community_complaint` violation after repeated breaches.
- **Effective:** the 0.7 efficacy factor is inside `deliveryFactor`, so a breached pass
  delivers 30% less effective water into `soil.waterMm` — a real production effect.
- **Observable/recoverable:** the order gate returns `setbackBreach`, `setbackUnknown`
  (when no distances are persisted) and `warnings`; the `get_field_status` budget view
  exposes the right/volume/window/winterisation/priority block.
- **Settled/durable:** distances persist on the field; the violation count persists in
  compliance state. No ledger post for the setback itself.
- **Repeatable/economical:** deterministic on persisted distance + depth.

## Classification note

`fieldWaterBudgetView` is **not** an orphan: it is the live read-side projection used by
`get_field_status`. `frostGuardActiveOn` is likewise live (water operations status,
`advanceWaterOpsNight`, `observe-views`). `yield.ts#waterStressFactor` remains advisory
(no production caller) as documented.

## Outcome

Setbacks are consumed at settlement and change delivered water; the budget view is a live
advisory reader. Source-verified; runtime not re-probed.
