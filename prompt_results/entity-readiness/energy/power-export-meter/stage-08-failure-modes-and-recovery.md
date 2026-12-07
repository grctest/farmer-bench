# Stage 8 — Failure modes and recovery

## Stage question

Are the named failures specific, non-destructive and recoverable without minting cash: no meter, caller-supplied kWh, duplicate settlement, caller-supplied price, grid outage, lien-blocked payout, missing enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | All codes registered in `tool-codes.ts`. |
| Reachable | Pass | source-verified | Each guard is on the real path. |
| Executed | Pass | source-verified | Returns before mutation. |
| Effective | Pass | source-verified | No cash/meter change on rejection. |
| Observable | Pass | source-verified | Specific codes and enabling tools. |
| Settled & durable | Pass | source-verified | State unchanged. |
| Repeatable | Pass | source-verified | Retry gives the same result. |

## Evidence matrix

| Failure | Location | Code / recovery | Evidence class | Verdict |
|---|---|---|---|---|
| No meter | `settlePowerExport` 656-665 | `NO_POWER_EXPORT`, `settle_energy_contracts` | source-verified | Specific. |
| Caller kWh | handler 107-109 | echoed `ignoredArgs` | source-verified | Ignored. |
| Duplicate | 635-655 | `ALREADY_SETTLED` or `NO_POWER_EXPORT` | source-verified | Pays nothing. |
| Caller price | 107-109 | echoed `ignoredArgs` | source-verified | Ignored. |
| Grid outage | 624-634 | `GRID_DOWN` → `PRECONDITION_FAILED`, `get_power_status` | source-verified | **Partial:** bypassed with a usable generator (PE-01). |
| Lien-blocked | `diversification.ts` 83-96, 119-125 | `SALE_REQUIRES_LIEN_RELEASE`, `release_lien` | source-verified | Specific; fires even with no balance (PE-04). |
| Missing enabling tool | registry lookup | all advertised names resolve (`release_lien`, `settle_energy_contracts`, `get_power_status` exist) | source-verified | No dead reference. |

## Trace

Dispatcher → `findTool` → phase → available filter → arg validation → handler → lien check → engine guards → rejection envelope with original state → `toolStatusForCode` → failure counter/lock.

## Source-verified specifics and gaps

- Rejections are specific and non-destructive (source-verified).
- PE-01 is the only case where an intended failure is not enforced.
- PE-04: the lien rejection is returned before the balance check, so an agent with a pledged site and no meter is told to release a lien instead of being told there is nothing to settle.
