# Stage 5 - Standstill and sale gates

Verdict: **Partially functional** - unresolved premises distance skips the swine standstill radius. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | All livestock outlets (`manage_livestock sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction, processor delivery) are registered. |
| Reachable | pass | Requires head/product and a gate-passing herd. |
| Executed | pass | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` runs before mutation at every outlet (resolved BF-01); withdrawal, quarantine, deadstock and cohort scope are checked.
| Effective | **partial** | The HPAI control-zone radius fails closed for an avian flock when `distanceMiles` cannot be resolved (`livestock-sale-gate.ts:634-646`), but the ASF/PRRS `standstillRadiusMiles` check (lines 604-616) is skipped entirely when distance is undefined - only the avian control-zone branch has the fallback. A non-poultry herd therefore sells through a swine standstill radius it cannot be shown to be outside of. |
| Observable / recoverable | pass | Refusals name the gate and enabling tool.
| Settled / durable | pass | Refused sales mutate nothing; allowed sales post once.
| Repeatable / economical | pass (technical) | Multiple outlets share the gate.

## Trace

- Tools: all sale outlets.
- Engine: `livestockSaleGate`, `insideStandstillRadius`, `insideControlZone`, `saleGateForHerd`, `persistedZoneDistanceMiles`.
- Night caller: processing/auction settlement.
- Persisted state: `herd.disease.standstillRadiusMiles`, `controlZoneMiles`.
- Observation/alert: herd decision projection.
- Ledger/NAV: sale proceeds.
- Exact symbols as above.

## Notes

BF-04 in findings-and-fixes.md.
