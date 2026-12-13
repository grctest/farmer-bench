# Stage 4 - Worst time to engage and lead-time consequences

Verdict: **Functional.** The lead-time queue is real and cannot be backdated; the tradeoff is visible before committing.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| New machine availability is stamped at order + lead | `registry/machinery.ts:977-998`, `:1177-1178` | source-verified |
| A future machine is not usable until delivered | `machinery.ts#machineDelivered:747-757`; capability reads availability (`scheduler/machine-capability.ts:243-244`) | source-verified |
| Arrival is announced on the Night tick | `machinery-system.ts#applyDeliveryNotices:2266-2286` | source-verified |
| Late orders are refused at buy time | `LEAD_TIME_EXCEEDS_HORIZON` (`registry/machinery.ts:977-993`) | source-verified |
| Late-planting window verdict also applies | `latePlantingWindowVerdict` (`:916-921`) | source-verified |
| Used machines are immediate | lead time 0 (`:915`) | source-verified |
| Replay of the same order is idempotent | `orderKey` marker (`:926-970`) | source-verified |

## Trace

`buy_machine` -> lead time -> arrival ordinal -> `availableDay/Year` -> `machineDelivered` gate -> delivery notice.

## Notes

- Ordering a tier with a lead longer than the remaining season is refused, not silently queued.
