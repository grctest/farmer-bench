# Gate 4 — Propagating

**Verdict: Partially functional (source-verified).**

Each hop needs a persisted carrier and a live reader at the target. Two hops fall back to
caller-supplied values.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `sell_product`, `move_herd`, `spray_field` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `livestock-sale-gate.ts#livestockSaleGate`; `community.ts#recordDriftComplaint` |
| Scheduler / Night caller | Night disease pass |
| Persisted state | `HealthEpisodeState`, `HerdState.disease`/`movements`, lot `sourceHerdId`/`origin`, neighbour `standing` |
| Observation / alert | `herdDecisionProjection`, `fieldDecisionProjection` |
| Recovery action | treatment, containment |
| Buyer / disposal gate | `livestockSaleGate`, `lotConsumptionBlock` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` |
| Evidence class | source-verified |

## Notes
- **Solid hop**: drift → complaint → standing → buyer terms, all through persisted neighbour state
  (`community.ts:827-895`).
- **Gap hop 1**: premises distance. `persistedZoneDistanceMiles` returns `undefined` unless the herds
  share a premises or a movement links them (`livestock-sale-gate.ts:385-398`), and non-avian species
  are not blocked when distance is unresolved (`:567-580`).
- **Gap hop 2**: processor acceptance reads caller booleans `clinicalSick`, `quarantined`,
  `withdrawalActive` (`livestock-processing.ts:964-999`) rather than persisted herd ids.
  (Enhancement pass: both callers run `livestockSaleGate` first and return on refusal
  (`markets.ts:1419`, `registry-livestock-depth.ts:517`) and neither passes these booleans, so this
  is defense-in-depth drift, not an open hop; F2 is downgraded to Low.)
See `findings-and-fixes.md` F1, F2.
