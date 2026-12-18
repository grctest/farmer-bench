# Stage 1 - Orientation

## Question
Can the agent see raw/finished lots, line ids, daily capacity, shelf life, spoilage, engine-controlled finished-good prices, obligations and the enabling tools before acting?

## Public surface traced

| Tool | Registration | Schema / handler | What it returns |
|---|---|---|---|
| `get_value_added_status` | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` order 146.2, domain `field_work`, phase `*`, `readOnly: true` | handler at 180-304 | `lines` (id, kind, label, capacityKgPerDay, usedTodayKg, resaleValueCents, resaleSettlement), `batches` (with ageDays, shelfLifeRemainingDays, spoilageSharePct, packagingCostCents), `profiles` (`PROCESSING_LINES`), `finishedLots` (`VAL-LOT-*`: register `salePriceCentsPerKg`, `expectedRevenueCents`, batch/shelf-life fields, spoiled enabling tool) |
| `get_postharvest_status` | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` order 143, phase `*` | handler at 137-198 | `lines`, `processedKg`, `profiles`, `capacityRemainingKgByLine`, `gradedLots` (gradeAgeDays, shelfLifeDays, spoiled, enablingTool) |
| `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 0, phase `*` | `src/farmbench/engine/observe.ts#buildObservation` | `valueAdded` slice from `valueAddedObservation` (`src/farmbench/engine/observe-alerts.ts:2304`) and `postharvest` view; alerts include `valueAddedAlerts` and `postharvestAlerts` |
| `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` order 151.5, phase `*` | `profit-opportunities.ts#opportunityAvailabilityReport` | `value_added_line`, `value_added_batch`, `postharvest_line`, `processing`, `direct_sale`, `sell_direct_channel` and their prerequisites |
| `get_upcoming_obligations` | `src/farmbench/tools/registry/finance.ts#financeToolEntries` order 26.5, phase `*` | `finance/obligations-night.ts#upcomingObligationItems` | Payable wall only (`PAYABLE_SCHEDULED_KINDS`); value-added expiry rows are **not** included |

Availability predicate: none of the value-added / post-harvest entries carries `available(state)` or a `prerequisite` domain; they are phase-gated only (`M/A/E`, or `*` for reads). `sell_product` is in `LIVESTOCK_ONLY_TOOLS` but `availableToolsForState` (`src/farmbench/tools/registry.ts:1053-1088`) re-admits it when `hasDomain(state,'livestock')` **or** when `state.inventory` holds a `processed_*` lot / value-added lines or batches exist (lines 1058-1061, 1077). `sell_direct` has no availability gate.

## What is disclosed
- Owned line ids and profiles, per-line remaining capacity, batch ids with engine shelf-life remaining and spoilage share, finished-lot register price and expected revenue.
- Post-harvest line ids, today's processed kg, graded lots with age and enabling tool (`sell_direct` or `dispose_expired_finished_good`).
- Alerts and deadline rows: `advanceProcessingNight` writes `NOTICE-VALUE-ADDED-EXPIRY-DEADLINE-<batch>`, `...-CURE-DEADLINE-...`, `...-EXPIRED-...` with `dueYearIndex`/`dueDay`; `recordNightNotice` mirrors them into `state.scheduled`, and `observe-views.ts:5120-5128` projects every scheduled item through `scheduledDeadline` so they do reach the deadline wall (the `namedDeadlines` filter at `observe-alerts.ts:877-884` is not the only reader).

## What is hidden or drifts
- `get_value_added_status.finishedLots[].expectedRevenueCents` is `registerPrice x lot.quantity`; it ignores the direct-channel premium, the certification premium and the grade haircut actually applied at settlement (`market-channels.ts:1192-1244`). The readout and the payable differ.
- `get_market_channels` filters channels by `channel.crop_ids.includes(cropId)` (`src/farmbench/tools/registry/quotes.ts:304-307`). No channel lists a `processed_*` id, so querying with the finished product returns **zero channels**, although `sell_direct` deliberately bypasses the `crop_ids` check for finished goods on direct channels (`market-channels.ts:540-545`). Listing with no crop id uses the `*` counter bucket, which does not match the sale's `channel:processed_<kind>:bu` bucket.
- `get_upcoming_obligations` does not show value-added batch deadlines; only the observation deadline slice and the inbox notices do.
- `get_value_added_status` does not list raw input aliases or accepted units; the agent learns them from `PROCESSING_LINES` profiles (which omit `inputAliases`) or from the tool description.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | one entry per name; phase `*`/`M/A/E`; no placeholder/shadow | source-verified |
| Reachable | Pass | read tools need no prerequisite; `sell_product` re-admitted by value-added inventory | source-verified |
| Executed | Pass (read-only) | handlers return projections; no mutation | source-verified |
| Effective | Partial | finished-good expected revenue ignores the settlement stages | source-verified |
| Observable | Partial | batch/line/lot state and deadline notices are visible; channel capacity for finished goods is not | source-verified |
| Settled and durable | n/a (read) | no ledger posting in stage 1 | source-verified |
| Repeatable | Pass | pure reads; same state yields same rows | source-verified |

## Findings raised here
- VA-06 (Low): finished-good readouts disagree with settlement and with channel discovery.
