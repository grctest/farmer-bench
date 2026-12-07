# Gate 8 — Valued and refused correctly

**Verdict: Fail at live outlets (source-verified).** Intended gate exists but is advisory only.

| Field | Evidence |
|---|---|
| Public tool / action | `sell_spot`, donation, feed diversion, custom work, insurance, salvage, collateral |
| Handler | `resolveDroughtOutlets` (`water-rights.ts:527`) → `droughtOutletLotBlock` (`:403`) |
| Engine mutation | none — "advisory-only decision set ... without changing settlement" (`:521-526`) |
| Scheduler / Night caller | n/a |
| Persisted state | lot grade not updated; no dock persisted |
| Observation | `data.droughtOutletAdvisory` (`markets-tool-sell-spot.ts:862`) |
| Recovery action | n/a |
| Buyer / disposal gate | `sharedOutletLotBlock` is consulted inside the advisory, not by the sale price |
| Ledger / NAV | sale settles at `unitPrice`/`effectivePrice` (`:873-876`), not `payableMultiplier` → NAV overstated for damaged lots |
| Exact source symbol | `droughtOutletLotBlock`, `resolveDroughtOutlets` |
| Evidence class | source-verified |

At `severity >= 1` `droughtLotGradeCeiling` returns `condemned` (`water-rights.ts:364`), yet the spot sale still quotes `unitPrice`. F11-1 records the fix. Caller override keys *are* echoed (`ignoredWaterOutletArgs`, `:340`), so grade/price relabelling through arguments is resisted; the gap is that the drought decision itself is not consumed.
