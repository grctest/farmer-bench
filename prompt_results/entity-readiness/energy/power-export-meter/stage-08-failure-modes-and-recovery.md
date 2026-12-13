# Stage 8 - Failure modes and recovery

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Are no-meter, caller kWh, duplicate settlement, caller price, grid outage, lien-blocked payout and missing enabling tool each rejected specifically, non-destructively and recoverably?

## Evidence matrix

| Failure | Code and data | Destructive? | Recovery |
|---|---|---|---|
| No meter / empty balance | `NO_POWER_EXPORT` (canonical) with `enablingTool: settle_energy_contracts`, `exportMeterKwh: 0`; alias `NOTHING_TO_SETTLE` (`power-system.ts:695-704`; `diversification.ts:136-138`) | No | Settle an energy contract first |
| Caller-supplied kWh | No authoritative kWh key; `exportKwh` echoed in `ignoredArgs` (`diversification.ts:106-108`) | No | none |
| Duplicate settlement | `ALREADY_SETTLED` with last/current sequence (`power-system.ts:675-694`) | No | none |
| Caller-supplied price | `priceCents`/`tariffCentsPerKwh` echoed in `ignoredArgs` | No | none |
| Grid outage | `GRID_DOWN` -> `PRECONDITION_FAILED`, `enablingTool: get_power_status`, meter and cash intact (`:661-671`) | No | Wait for grid or read status |
| Lien-blocked payout | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: release_lien` (`diversification.ts:82-95`) | No | Release the lien |
| Missing enabling tool | The empty-meter refusal names `settle_energy_contracts` | No | Follow the tool |

## Trace

1. Order in the handler: lien -> engine grid gate -> once-key gate -> empty-meter gate -> posting. No path mutates state before a successful posting.
2. Every code is a registered tool/domain code, so none is classified as a harness error.
3. Recovery is a named tool or waiting.

## What holds

- All refusals are specific and non-destructive; no cash is minted.
- The duplicate guard is ledger-based.

## Gaps

- The canonical empty-meter code and its alias differ (EN-PE-04) - a cosmetic inconsistency, not a recovery failure.

## Finding links

EN-PE-04 (Low).
