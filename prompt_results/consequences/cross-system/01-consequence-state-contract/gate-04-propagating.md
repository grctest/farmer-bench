# Gate 4 — Propagating

**Verdict: Partially functional (source-verified).**

Most propagation uses persisted ids, but one hop (premises/zone distance) depends on a
caller-supplied value when no persisted link exists.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `manage_livestock`, `sell_product`, `spray_field` |
| Registration / availability predicate | `availableToolsForState` |
| Handler | `invokeToolCore` |
| Engine mutation | `livestock-sale-gate.ts#livestockSaleGate`, `community.ts#recordDriftComplaint` |
| Scheduler / Night caller | `runScheduler`, Night disease pass |
| Persisted state | `HealthEpisodeState.herdId`, `InventoryLotState.sourceHerdId`/`origin`, `HerdState.movements`, neighbour `standing` |
| Observation / alert | `observe-alerts.ts#herdDecisionProjection` |
| Recovery action | treatment, containment, apology/remediation |
| Buyer / disposal gate | `livestockSaleGate`, `lotConsumptionBlock` |
| Ledger / NAV settlement | `postLedgerEntry`, `computeNav` |
| Exact source symbol | `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` |
| Evidence class | source-verified |

## Notes
`persistedZoneDistanceMiles` (`livestock-sale-gate.ts:385`) resolves distance only for the same herd,
the same premises, or a premises named in `herd.movements`. Otherwise it returns `undefined`, and the
control-zone/standstill branch then only fires for avian species (`:567-580`). A non-avian herd near an
infected premises with no persisted linkage is not blocked from this path. See
`findings-and-fixes.md` F1.
