# Stage 12 — Profit, invariants and repeatability (`home_place_40`)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Invariants | `assertStateInvariants` checks unique parcel/lease ids, lease installments, owned market value, no mortgage on leased land | Pass |
| Parcel↔field parity | No invariant ties a parcel to its field(s) or their acreage; features can be silently lost (LAND-A) | **Gap (LAND-D)** |
| Year boundary | Tenure, soil, history, zones and lease terms persist; history bounded to four seasons | Pass |
| Second season | Renewal or buyout path exists; zone history can lag (L-04) | Partial |
| Cash-flow reconciliation | Buy/sell posts once through the balanced ledger; rent through the obligation path | Pass |
| Economics | No fixed-seed 365-day evidence; catalog provenance is estimate/low | **Not verifiable** |

Finding **LAND-D** (Medium, prompt L-06): extend `assertLand` with parcel↔field existence/acreage/feature parity. Positive regression: a field with a pivot feature implies `parcelSupportsIrrigation`. Negative regression: a mismatched acreage fails the sweep.
