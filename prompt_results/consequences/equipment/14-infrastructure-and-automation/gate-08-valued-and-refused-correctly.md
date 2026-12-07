# Gate 8 — Valued and refused correctly

**Verdict: Partial (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Asset resale; dependent crop/livestock outlet |
| Handler | `infrastructureAssetNavCents` (`infrastructure-service.ts:353`), `auctionSettlement` (`machinery.ts:1973`), shared lot outlet gate |
| Engine mutation | NAV write-down by condition/failed; resale by condition |
| Scheduler / Night caller | scoring |
| Persisted state | asset condition |
| Observation | NAV breakdown |
| Recovery action | repair |
| Buyer / disposal gate | lot grade gate; lien sale guard |
| Ledger / NAV | `computeNav` |
| Exact source symbol | `infrastructureAssetNavCents` |
| Evidence class | source-verified |

Resale and NAV consume condition. Gap: predation (an economic consequence of failed enclosure) is not valued from fence condition (F14-1), so a failed asset's dependent-product loss is not on the same truth.
