# Stage 1 — Identity and state

**Result: fully functional.** All applicable gates pass (source-verified; no
runtime probe).

The weed system is soil state, not a weed-program strategy. Its identity is
carried by bounded per-field numeric state derived from engine constants, not
from caller labels, and published through `scout_field` / `get_field_status`.

## Evidence matrix

| Gate | Status | Source symbol / evidence | Evidence class |
|---|---|---|---|
| Exposed — one registry entry, correct phase/domain | Pass | `scout_field` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `get_field_status` in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (order 1.5, `observe`, phase `'*'`). `TOOL_BY_NAME` throws on duplicates (`registry.ts:908–917`). | source-verified |
| Reachable — state-derived numbers | Pass | `DEFAULT_WEED_SEEDBANK = 0.15`, `DEFAULT_HERBICIDE_CARRYOVER = 0` (`application-constraints.ts:876,879`); `weedStageFromSeedbank` bands `WEED_STAGE_SMALL_MAX 0.25` / `WEED_STAGE_MEDIUM_MAX 0.5` (`:846–890`). | source-verified |
| Executed — real handler | Pass | `scout_field` handler `field-work.ts:704–1014`; `get_field_status` handler `observability.ts:504+`. | source-verified |
| Effective — bound, non-minting | Pass | `assertFieldChemicalState` rejects non-finite or out-of-`[0,1]` `weedSeedbank` / `herbicideCarryover` and out-of-range spray resistance (`invariants.ts:701–718`). | source-verified |
| Observable | Pass | `scout_field` returns `weedLadder` and `resistance`/`resistanceVisiblePressure` (`field-work.ts:988–1008`); `get_field_status` returns `weedRisk` (`observability.ts:479–492`). | source-verified |
| Settled / durable | Pass | Field state persists as `field.weedSeedbank`, `field.herbicideCarryover`, `field.weedResistance` (optional seam), updated nightly in `agronomy.ts:1481–1497` and `crop-operations.ts:1814+`. | source-verified |
| Repeatable | Pass | Bounds are recomputed from state on every read; no caller-supplied seedbank/carryover enters state. | source-verified |

## Complete trace

- **Public tool/action + schema:** `scout_field` (`field_work` domain, phases
  `M/A/E` plus `'*'` read eligibility per registry normalization) with
  `focus` including `weed`; `get_field_status` (`observe`, phase `'*'`,
  `field_ids[]`, `cursor`/`limit`, `include_zones`). Provider schemas are the
  closed per-tool `inputSchema` built by
  `registry.ts#canonicalizeProviderSchema`; dispatch uses
  `validationInputSchema` and `normalizeToolArgKeys` /
  `validateToolArgs` (`dispatcher.ts:1361–1362`).
- **Registration / availability:** `TOOL_REGISTRY` (frozen, duplicate-checked),
  `providerVisibleTools`, `availableToolsForState`. Neither weed read is a
  placeholder or shadow registration.
- **Handler:** `field-work.ts` `scout_field` constructs `weedLadder` from
  `weedLadderCostOrdering(weedLadderRow)` and `scoutingVisibleResistance`;
  `observability.ts` `getFieldStatus` builds `weedRisk`.
- **Engine mutation:** none on a read; the handler returns a replacement state
  unchanged and the dispatcher commits it only after validation/idempotency.
- **Night writer:** `agronomy.ts:1481` `advanceWeedSeedbank` and `:1493`
  `decayHerbicideCarryover` write `field.weedSeedbank` /
  `field.herbicideCarryover` on every tick, including bare fields.
- **Invariants:** `assertFieldChemicalState` (called by
  `assertStateInvariants` from `runTick`, `tick.ts:117`) bounds the fields and
  validates `fieldMoaResistance`.
- **Observation/alert:** `field-work.ts:988–1008`; `observability.ts:452–492`
  (`WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_BUILDING`, `WEED_RESISTANCE_LIMIT`,
  `HERBICIDE_CARRYOVER_HIGH`).

## Notes

- The `weedResistance` field is an *optional* seam written only by completed
  mechanical weed passes (`crop-operations.ts#weedResistanceForOrder`); an
  absent seam prices as no mechanical resistance. This is additive by design
  and does not break identity of the primary seedbank/carryover/resistance
  state.
- No finding in this stage. The previously reported "state shape not exposed"
  class of issue is not present in current source.
