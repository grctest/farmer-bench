# Stage 8 — Cancellation, penalties and failure modes

**Gate verdict: Partially functional** (BK-3: deposit silently forfeited).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Cancel returns colonies | Pass | Contract removed and seams filtered (`registry-apiary-contracts.ts:297-316`). |
| Cancel after window rejected | Pass | `POLLINATION_WINDOW_ELAPSED` at/after `endDay` or wrong year (`283-296`). |
| Cancel after settle rejected | Pass | Non-accepted contract → validation error (`276-282`). |
| Defined fee outcome | Fail | Reports `cancellationFeeCents: 0, feePolicy: 'none'` while the 25% deposit is neither refunded nor reported (`309-315`; deposit posted `438-509`). |
| Specific rejection codes | Pass | `NOT_FOUND`, `VALIDATION_ERROR`, `POLLINATION_WINDOW_ELAPSED`, `STALE_OFFER`, `DUPLICATE_YEAR`, `OVER_CAPACITY`, `NO_LIVING_COLONIES`, `INSUFFICIENT_FUNDS`. |
| No charge without placement/fallback | Pass | If not cancelled, Night settles as delivery or booking-fee-only with a note (`bees.ts:1649-1726`). |

## Trace

- **Tool / schema:** `manage_bees action=cancel_contract` with `contractId`.
- **Handler:** pure state transform; no ledger reversal
  (`registry-apiary-contracts.ts:265-317`).
- **Engine mutation:** removes contract, removes seams for released colonies.
- **Scheduler / Night:** cancelled contract never settles.
- **Persisted state / invariants:** contract disappears; apiary seams valid.
- **Observation / alert:** `CONTRACT_CANCELLED` payload names the colony IDs.
- **Ledger / NAV:** deposit remains as a cash outflow and `custom_work` credit;
  NAV effect not reversed.
- **Source symbols:** `manageApiaryContracts`, `POLLINATION_BOOKING_FEE_SHARE`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

This is the core cancellation defect: an agent that cancels is told there is no
fee but has already paid 25% of the quoted contract value. See BK-3.
