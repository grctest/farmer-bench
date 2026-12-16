# Stage 5 — Shelf life and packaging

**Verdict: partially functional.** Dated shelf life, Night decay and one-time expiry haircuts are real; packaging has no public state.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | partial | `get_value_added_status` exposes shelf life and expiry; no packaging tool/state |
| Reachable | pass | finished lots exist after a batch | source-verified |
| Executed | pass | `advanceProcessingNight` (`value-added-processing.ts:1196`) runs in the owner-only Night pass | source-verified |
| Effective | pass | `SHELF_LIFE_SPOILAGE_SHARE` = 0.6 haircut at expiry; `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` = 7 for graded lines; flower line shelf lives 10/14/365 days | source-verified |
| Observable | pass | `VALUE_ADDED_PENDING_EXPIRY_DAYS` alerts; `FinishedGoodSaleBlockWithSpoilage` |
| Settled/durable | pass | expiry stamp persisted; haircut once per lot |

## Trace

- Engine: `advanceProcessingNight` (1196), `SHELF_LIFE_SPOILAGE_SHARE` (294), `GRADED_LOT_ID_SUFFIX` (406), `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`postharvest.ts:199`), `FinishedGoodSaleBlockWithSpoilage`.
- Night caller: `runNightDomainPasses` → processing Night.
- Observation: `valueAddedAlerts`, `postharvestAlerts` (`observe-alerts.ts`).
- Persisted state: lot expiry day, spoilage share.

## Notes

- VA-2: packaging is engine-side only (the tool passes four args); an agent cannot choose packaging, see its state, or pay for it separately, so "packaging" is a label rather than a mechanic.
- One-time expiry is enforced by the lot stamp and the sale gate; a spoiled lot cannot be re-haircut.

## Fix

Add a packaging field to batches/finished lots, expose it in statuses and price it through the line cost; or remove the packaging claim from docs.
