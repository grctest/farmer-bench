# Stage 4 — Delivery discipline (ration / FCR)

**Stage verdict:** Partially functional.

**Scope:** integer-kg feed from a real lot, sequential share allocation, hunger/thirst tiers, bunk-space intake discount, sorting waste, ration-switch penalties through Night; advertised seven-day transition; repeated-call idempotency.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified | `manage_livestock` M/A/E, livestock-gated. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#V3_HANDLER_ARG_KEYS` | source-verified | `quantityKg`, `bunkCmPerHead`, `transitionDays` exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | source-verified | Aliases normalized. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (289–563) | source-verified | Integer-kg check 329–338; abrupt switch stamp 394–405; sorting waste 423–437. |
| Engine mutation | `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `#hungerTierForShare`, `#thirstTierForShare`, `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` (328) | source-verified | Sequential shares and 7-day window. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (239–246), `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (331–404) | source-verified | Switch penalty and bunk discount hit gain/health. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `RATION_TRANSITION_DAYS` (livestock-ration.ts:322) | source-verified | Lot quantity integer and bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1377) | source-verified | No bunk/hazard code in published nutrition slice. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#collectRawSums` (448–456) | source-verified | Remaining lot value stays in NAV. |

## Positive path

`quantityKg` must be a safe integer ≤ lot quantity (registry-livestock.ts:329–338); the lot's quantity and value fall together (458–463). An abrupt switch (`transitionDays < 7`) stamps `lastRationChangeDay`, and `rationSwitchPenalty` applies a 0.6/day health penalty inside the seven-day window (livestock-ration.ts:322–340; livestock-husbandry.ts:231–246). Repeated calls consume further real kg rather than reusing the same units; no double-debit of one kg is source-visible.

## Negative / guard path

Because the physically consumed lot is always the single `inventoryLotId` while `components` is caller-declared (RF-01), bunk/sorting math can be credited to ration lines that were never debited. There is no per-component `consumedComponents` receipt.

## Findings

- RF-01 (High): single-lot debit under a multi-component declaration — [findings-and-fixes.md](findings-and-fixes.md).
