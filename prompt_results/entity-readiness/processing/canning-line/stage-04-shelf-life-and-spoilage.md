# Stage 04 — Shelf life and spoilage — canning line

**Stage verdict:** Partially functional (source-verified)

`advanceProcessingNight` ages batches and applies one 0.6 haircut past 365 days with a cash-neutral write-down; observation discloses no age/days-to-expiry (VF2). For canning, a 365-day life falls outside a fresh 365-day season (VF4).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Nightly caller | `engine/labor-system.ts:691` | source-verified | PASS — `advanceProcessingNight(next, clock)` on the shared night path. |
| Shelf-life haircut | `engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE:283 / #advanceProcessingNight:825-831` | source-verified | PASS — 0.6 once when `now >= produced + shelfLifeDays`. |
| Ledger write-down | `engine/value-added-processing.ts#advanceProcessingNight:836-863` | source-verified | PASS — one `losses`/`inventory` posting; `batch.spoiled` guard prevents a second. |
| Age disclosure | `engine/observe-alerts.ts#valueAddedObservation:1435-1445 / #valueAddedAlerts:1419-1432` | source-verified | FAIL-ish — counts only; no `ageDays`/`daysToExpiry` (VF2). |
| In-horizon expiry | `engine/value-added-processing.ts#PROCESSING_LINES:canning` | source-verified | FAIL — 365-day life exceeds a fresh 365-day horizon (VF4). |

## Complete trace

1. Public tool/action: none for the night pass; the observable surface is `get_value_added_status` (`phase '*'`) and the observation tail.
2. Registration/availability: `advanceProcessingNight` is an engine helper, not a tool; runs from the shared Night/labour path on any farm that has `valueAdded.batches`.
3. Handler/engine mutation: filter `!spoiled && now >= produced + shelfLifeDays`; reduce each expired lot's `valueCents` by `SHELF_LIFE_SPOILAGE_SHARE`; set `batch.spoiled = true`; post one cash-neutral `losses`/`inventory` entry.
4. Scheduler/Night: `labor-system.ts:691`. Persisted state/invariants: one write-down per batch; `computeNav` inventory bucket falls by the same amount.
5. Observation/alert: `value_added:spoilage` alert names `get_value_added_status`; compact `valueAddedObservation` publishes counts only; the status tool exposes raw `producedYearIndex/producedDay/shelfLifeDays` from which age is derivable but not published (VF2).
6. Ledger/NAV: write-down posted once; no cash movement. Repeat nights on a spoiled batch post nothing.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
