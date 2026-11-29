# Stage 04 — Shelf life and spoilage — Freezing line

**Stage verdict:** Partially functional (source-verified)

`advanceProcessingNight` ages stock once at 180 days and applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` with a cash-neutral ledger write-down; the compact observation omits age fields (VF2) and the packaged bonus is unreachable (VF4).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Night caller | `engine/labor-system.ts#advanceNightPasses:691` | source-verified | PASS — `advanceProcessingNight(next, clock)` runs in the shared night pass. |
| Expiry arithmetic | `engine/value-added-processing.ts#advanceProcessingNight:840-846` | source-verified | PASS — `now >= producedDayIndex + 180`. |
| Spoilage share | `engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE:283` | source-verified | PASS — 0.6 haircut, once per batch (`!batch.spoiled`). |
| Ledger write-down | `engine/value-added-processing.ts#advanceProcessingNight:852-879` | source-verified | PASS — cash-neutral `losses`/`inventory` posting (CF5 fixed). |
| Observable age | `engine/observe-alerts.ts#valueAddedObservation:1435-1446` | source-verified | FAIL — VF2: no `ageDays`/`daysToExpiry` for value-added batches. |
| Packaged shelf-life bonus | `engine/value-added-processing.ts:284-285,726-727` | source-verified | FAIL — VF4: +7-day bonus never set because tool omits `packaged`. |

## Complete trace

1. Public tool: no dedicated spoilage tool; the batch tool returns cost/kg and the status tool returns batch records.
2. Scheduler/Night: `advanceProcessingNight` invoked from `labor-system.ts:691` on each night pass; second night is a no-op for an already-spoiled batch.
3. Engine mutation: expired lot `valueCents` scaled to 40%; batch `spoiled = true`; one inventory-credit/loss-debit posting.
4. Observation: `valueAddedAlerts` emits only a spoiled count; `get_value_added_status` exposes produced date and shelf-life days but no derived countdown.
5. Sale gates: `sell_direct` and `sell_product` both return `EXPIRED_PRODUCT` for a spoiled batch (`market-channels.ts:660-674`, `markets.ts:151-155`).
6. Invariants: cash-neutral write-down keeps ledger and NAV reconciled; no cash mint.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: VF2, VF4. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
