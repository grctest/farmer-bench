# Stage 1 — Orientation

**Verdict: Fully functional** (source-verified; not runtime-probed).

Scope: `get_value_added_status`, `get_postharvest_status`, `get_observation`,
`get_profit_levers`, `get_upcoming_obligations`. Can the agent see raw/finished lots, line ids,
daily capacity, shelf life, spoilage, engine-controlled finished-good prices, obligations, and
enabling tools? Yes, all of these are published from persisted state.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler | Engine read | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Exposed | `get_value_added_status` (schema keys `lineId`, `lot_id`) | `valueAddedToolEntries` order 146.2 (`tools/registry/value-added-processing.ts:193`), domain `field_work`, phase `*`, `readOnly`, no state gate | reads `extendedSystems.valueAdded`, `structures`, `inventory` | no mutation | lines (capacity, `usedTodayKg`), batches (age, `shelfLifeRemainingDays`, `spoilageSharePct`), finished lots (`salePriceCentsPerKg`, `expectedRevenueCents`, `spoiled` + `dispose_expired_finished_good`) | resale via `auctionSettlement` | source-verified |
| Exposed | `get_postharvest_status` (`lineId`, `lot_id`, `days`) | `cropAnimalExpansionToolEntries` order 143 (`tools/registry/crop-animal-expansion.ts:140`), phase `*` | reads `postharvest.lines`, `processedKg`, graded lots | no mutation | `capacityRemainingKgByLine`, graded `gradeAgeDays`, `spoiled`, enabling tool | none | source-verified |
| Exposed | `get_observation` | `observeToolEntries` order 0, phase `*` | `src/farmbench/engine/observe.ts#buildObservation` | publishes `valueAdded` and `postharvest` slices only when seams exist (`observe.ts:6534`, `6546`) | `valueAddedAlerts` (`observe-alerts.ts:2540`) and `postharvestAlerts` (`:2803`) fanned into alerts (`observe-views.ts:7637`) | none | source-verified |
| Exposed | `get_profit_levers` | `profitLeversToolEntries`; phase `*` | `profit-opportunities.ts` | static levers `value_added_line` → `build_processing_line`, `value_added_batch` → `process_value_added_batch`, `postharvest_line` → `build_postharvest_line` | availability report explains prerequisites | none | source-verified |
| Exposed | `get_upcoming_obligations` | `financeToolEntries` (`tools/registry/finance.ts:1192`), phase `*`, readOnly | `obligations-night.ts#upcomingObligationItems` | wages, scheduled payables, term loans, premiums, rent, property tax | explicitly excludes receivables and limit orders | none | source-verified |
| Reachable | Tool visibility | no `available` gate on value-added tools; `sell_product` admitted when processed inventory or value-added lines/batches exist (`registry.ts:1092-1127`) | — | — | `remainingKg` derives capacity minus used | — | source-verified |
| Observable | Deadline wall | `state.scheduled` → `scheduledDeadline` (`observe-alerts.ts:736`) | — | VA Night notices mirror `scheduled` rows (`value-added-processing.ts:388`) | value-added kind rows get **no** enabling tool and are never pruned (VA-05) | — | source-verified |

## Trace

1. **Discovery.** All five orientation tools are registered once and available in every phase;
   the value-added tools carry no state prerequisite, so the static `PROCESSING_LINES` profiles
   are readable before a line is built.
2. **Raw/finished lots.** `get_value_added_status.finishedLots` filters `lot.id.startsWith('VAL-LOT-')`
   and joins each lot to its persisted `ProcessingBatchState`, exposing batch id, effective shelf
   life and remaining days, spoilage share, engine register price
   (`finishedGoodPriceCentsPerKg`, `value-added-processing.ts:211`) and expected revenue.
   Raw lots are visible through `get_inventory`.
3. **Shelf life and spoilage.** `valueAddedAlerts` emits a `finance`/medium alert for spoiled
   batches (enabling `get_value_added_status`) and a pending-expiry alert inside the 7-day window.
   `postharvestAlerts` emits capacity-full and graded-shelf-life alerts with live enabling tools.
4. **Engine-controlled prices.** Register prices are static engine data; no read path derives a
   price from caller arguments. `expectedRevenueBasis: 'register_gross'` is labelled.
5. **Obligations.** `get_upcoming_obligations` is a payable wall and does not list finished lots
   or collections. A value-added expiry notice mirrored into `state.scheduled` appears on
   `Observation.deadlines` via `scheduledDeadline`, but its kind mapping omits `enablingTool`
   (VA-05).
6. **No hidden state.** Observation slices appear only when `extendedSystems.valueAdded` /
   `postharvest` exist, so a fresh farm shows no phantom value-added records.

## Gaps

- The 6-line ownership cap (`MAX_PROCESSING_LINES = 6`) is only discovered when a seventh build
  returns `RECORD_CAP_EXCEEDED`; it is not published on the orientation surface (Low).
- VA-05 (stale mirrored deadline) and VA-07 (expiry-day wording) are in `findings-and-fixes.md`.

