# Stage 1 — Orientation

**Public tools:** `get_field_status` (`*`), `get_variety_ranking` (`*`), `get_market_offers`
(`*`), plus `get_soil_report` / `get_soil_status` (stage 6).

**Verdict:** **fully functional** (as a read). The agent can ground on soil class, compaction,
stone, lime, water and field history, read the registered ranking, and read destination prices
separately. The ranking read does **not** consume market destination — that combination is the
agent's job (see VS-01).

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `get_field_status` registered once, phase `*`, no prerequisite | source-verified | `src/farmbench/tools/registry/observability.ts#getFieldStatus` L495-502 |
| Field status publishes soil class, stone load, compaction, field history | source-verified | `observability.ts` L600, L640, L648, L692, L1115 |
| `get_variety_ranking` registered once, phase `*`, accepts crop + fieldId + assumptions | source-verified | `src/farmbench/tools/registry/observe.ts#observeToolEntries` L1583-1695 |
| Ranking read applies field soil-class multiplier | source-verified | `observe.ts` L1599, L1620-1630, L1644-1650 |
| `get_market_offers` registered once, phase `*`, separate from ranking | source-verified | `observe.ts` L1714-1767 |
| Market offers derive spot/forward prices from market state + catalog, never caller price | source-verified | `observe.ts` L1722-1752 |
| Registry builds duplicate-free catalog and provider-visible set | source-verified | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` L844-894, `#providerVisibleTools` L968-970 |
| Availability filters by phase/domain/state; these three have none | source-verified | `registry.ts#availableToolsForState` L1054-1088 |
| Observation assembles field decisions and normalised enabling hints with live callers | source-verified | `src/farmbench/engine/observe.ts#buildObservation` L4413; `observe-alerts.ts#fieldDecisionProjection` L3427; `#noticeEnablingTool` L4564; callers `observe.ts` L3517, `foundation.ts` L284, `observe-views.ts` L5186 |

## Complete trace

- **Exposed.** `TOOL_BY_NAME` throws on duplicate registration at module load
  (`registry.ts#findTool`/`TOOL_BY_NAME` construction); a direct grep over
  `src/farmbench/tools/**/*.ts` finds exactly one `name: '...'` literal for each of the three
  tools. All three are `phase: '*'` with no `available`/`prerequisite` predicate, so
  `providerVisibleTools()` and `exportToolSchemas()` publish them (source-verified).
- **Reachable.** `availableToolsForState` admits all phase-`*` tools at opening; no cash,
  inventory, certification or enabling tool is required for a read. `get_variety_ranking`
  `field_id` (`fieldId`) and `get_field_status` `field_id`/`field_ids` aliases are in the
  provider-facing schema (`COMMON_TOOL_ARG_KEYS` includes `fieldId`, `field_id`, `field_ids`;
  `input-schema-fallbacks.ts#fallbackArgKeysFor` L1401-1420) (source-verified).
- **Executed.** `get_variety_ranking` validates crop id, finite non-negative `remainingGdd`,
  `frostRisk` in `[0,1]`, and resolves `fieldId` with `UNKNOWN_ID` on mismatch (observe.ts
  L1593-1630). It calls `rankVarietiesCanonical` with catalog, seed and day, then applies
  `soilClassYieldMultiplier(field?.soilClass)` to every choice (L1632-1650). `get_market_offers`
  builds `forwardOffers` from catalog crops with a base price and market state (L1724-1752).
- **Effective.** These are read-only projections; the only state change is none. The ranking's
  `expectedYieldFactor` changes with the field's soil class at the tool layer only; the
  ordering of choices is unchanged because the multiplier is a single scalar applied after
  `rankVarietiesCanonical` sorts (source-verified; see VS-01).
- **Observable and recoverable.** Unknown crop yields `UNKNOWN_CROP` with reason; unknown field
  yields `UNKNOWN_ID`; bad numeric assumptions yield `VALIDATION_ERROR` with named reason
  (observe.ts L1600-1618, L1624-1630, L1651-1656). No destructive path exists.
- **Settled and durable.** No ledger/NAV effect; no persisted decision. The absence of a
  persisted ranking decision is the substance of VS-01 (source-verified).
- **Repeatable and economical.** Reads are idempotent and free. Repeating with a different
  `fieldId` returns a rescaled factor, not a different ordering (source-verified).

## Notes / limitations

- No runtime probe was performed; reachability above is static (registry predicates), not a
  demonstrated dispatcher call.
- `get_market_offers` has no crop filter argument; the agent reads all crops and selects. This
  is not a blocker for the persona.
- The ranking is advisory and marks `catalogVarietiesIncluded`; its output is not persisted.
