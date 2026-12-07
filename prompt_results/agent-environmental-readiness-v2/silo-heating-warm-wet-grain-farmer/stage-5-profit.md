# Stage 5 — Profit

Does a fixed-seed warm wet year show a real bushel loss versus an aerated
counterfactual, with the event gate matching the risk predicate?

## Evidence matrix

| Capability | Status | Source | Evidence class |
| --- | --- | --- | --- |
| Bushel loss reaches lot value | Yes | `market-system.ts:571-597` | source-verified |
| `silo_heating` event actually rolls | No — proposal only | `storage-logistics.ts:1091-1112`; no catalog row | source-verified |
| Event gate matches risk predicate | Proposal claims yes, no live event | `storage-logistics.ts:1102-1106` | committed-artifact |
| `siloHeatingRiskLots` live caller | No | only defined at `:1048` | source-verified |
| Fixed-seed aerated counterfactual | Not found | repo-wide | source-verified (absence) |

## Per-stage trace

- **Tool/schema:** market sale, storage management.
- **Registration/availability:** storage/market tools.
- **Handler:** `siloHeatingLossBu` via market-system.
- **Engine mutation:** lot quantity/value.
- **Scheduler/Night caller:** market-system Night.
- **Persisted state/invariants:** non-negative quantity.
- **Observation/alert:** `SILO_HEATING` notice.
- **Ledger/NAV:** lot value → NAV.
- **Source symbol:** `SILO_HEATING_EVENT_PROPOSAL`
  (`storage-logistics.ts:1091`).
- **Evidence class:** source-verified for loss; economics not re-probed.

## Assessment

The loss is real, but the "event" half of the claim is unimplemented: there is
no `silo_heating` event row and `siloHeatingRiskLots` has no live caller. The
aerated-vs-warm counterfactual was not run. Verdict: not verifiable
economically. FB-SH-01.
