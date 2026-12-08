# Gate 4 — Propagating

**Verdict: Partially functional (source-verified).**

Spread reaches cohorts, premises, lots, processors, neighbours and buyers through persisted ids,
except two hops that depend on caller inputs.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `move_herd`, `sell_product`, processor delivery |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | movement records; disease state |
| Scheduler / Night caller | Night disease pass |
| Persisted state | `HerdState.movements`, `disease.controlZoneMiles`/`standstillRadiusMiles`, `materialLotId` |
| Observation / alert | `herdDecisionProjection` |
| Recovery action | treatment, standstill, cull |
| Buyer / disposal gate | `livestockSaleGate`, `processorDeliveryAcceptance` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Evidence class | source-verified |

## Notes
- **Solid hops**: disease → quarantine block; material-vector lot → quarantine block
  (`activeMaterialVectorEpisode`, `livestock-sale-gate.ts:491-526`); withdrawal → every outlet.
- **Gap hop 1**: `persistedZoneDistanceMiles` returns `undefined` for unlinked herds, and non-avian
  species are not blocked when distance is unresolved (`:385-398,567-580`).
- **Gap hop 2**: `processorDeliveryAcceptance` reads caller booleans (`livestock-processing.ts:964-999`).
  (Enhancement pass: both callers run `livestockSaleGate` first and return on refusal
  (`markets.ts:1419`, `registry-livestock-depth.ts:517`) and neither passes these booleans, so this
  is defense-in-depth drift, not an open hop; F1 is downgraded to Low.)
See `findings-and-fixes.md` F1, F2.
