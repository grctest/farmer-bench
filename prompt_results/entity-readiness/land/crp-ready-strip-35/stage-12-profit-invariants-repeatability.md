# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional / Not verifiable economically.** Structural paths for a full ownership season exist in source; second-season persistence and the invariant gate hold for the seams inspected, but no authorized fixed-seed run establishes profitability or dispatcher success. Evidence: source-verified (structural) / none (runtime). Persona: seed `1`, standard, 365 days; runtime not re-probed.

## Source-derived 365-day ownership reconciliation (arithmetic only, no runtime)

| Event | Day(s) | Source-derived value / gate | Inside horizon? | Source |
|---|---|---|---|---|
| Buy strip (catalog price) | any M/A/E | 180,000 × 35 = 6,300,000¢ + 2% closing 126,000¢ = 6,426,000¢; financed down ≥1,285,200¢ | yes | `parcels.json:52–61`; `leases.ts:844–861` |
| FSA enrollment / acreage report | 30 / 137 | `FSA_ENROLMENT_DEADLINE_DAY=30`, `FSA_ACREAGE_REPORT_DEADLINE_DAY=137`, required before `enroll_crp` | yes | `programs.ts:123–127`; `leases.ts:2167–2187` |
| Tile install (optional) | any | 95,000¢/ac × 35 = 3,325,000¢ design cost | yes | `tile-drainage.ts:70–75` |
| Sale auction window | 120–135 | reserve 6,300,000¢, neighbour bids deterministic | yes | `auctions.json:17–26` |
| Lease installments (if rented) | 1, 215 | two equal payments, once-keyed | yes | `lease-engine.ts:41`; `obligations-night.ts:407` |
| Lease notice / renewal | 185 | missed notice → uplift + renegotiation tool | yes | `lease-engine.ts:1583–1588` |
| FSA payment | 215 | once per year under `fsa_paid` marker | yes | `programs.ts:127,1516` |
| CRP rental sweep | ≈275 | month 10 → `round((9/12)×365)+1 = 275`; annual cap; breach withholding | yes | `calibrated-finance.ts:362,395–397`; `transfers-night.ts:349–472` |
| Year boundary | 365 → year 1 | tenure/soil/history/zones/mortgage persist in `FarmState` | yes | `state-model.md#Core and extensions`; `simulation.md#Phase clock` |

Source arithmetic can place every gate inside the horizon; it **cannot** prove cash flow, NAV delta, that the dispatcher admits each call, or that the run is profitable.

## Complete trace

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Repeatable season path (buy → CRP → tile → rent → sale/renew) | live handlers and Night callers traced in stages 2–11 | source-verified | Pass structurally |
| Soil state persists across tick/year | `field.soil` in core state; `updateSoilWithFlux` mutates persisted soil | source-verified | Pass |
| Crop history persists across year | `withFieldHistory` bounded to 4 seasons, `withFieldHistoryOncePerCropYear` dedupes | source-verified | Pass |
| Zone state persists | `field.zones`/`zoneHistories` committed by `createFieldZones`/zone commit; `zoneCropValues` reaches NAV | source-verified | Pass |
| Tenure persists | `LandParcelState.tenure` owned/leased; market value / mortgage survive | source-verified | Pass |
| `assertStateInvariants` holds | hub runs clock/ledger/land/soil/zone/lease checks; `assertLand` guards owned market value + leased no mortgage (but not parity — LAND-D) | source-verified | Pass with LAND-D caveat |
| Guard paths fail safely | auction below-reserve, lien guard, crop-stand sale block, cash shortfall, trafficability block all non-destructive with codes + enabling tools | source-verified | Pass |
| Technical support separately | CRP loop is live (enroll + Night rental); soil/history/zones/drainage/auction/NAV paths live | source-verified | Partially functional (findings) |
| Economic viability separately | no authorized fixed-seed run; scripted reference is dated committed evidence only | none | Not verifiable |

## Findings

- **LAND-D/L-06 (Medium)** — `assertLand` lacks parcel↔field parity, so LAND-A feature loss persists across ticks/year undetected. Exact fix + regressions in `findings-and-fixes.md`.
- **L-04 (Low)** — zone-history mirror lag on whole-field harvest (stage 6).
- **CRP-01 (Medium)** — display-only enrollment effects / no CRP NAV bucket / reactive-only plant gate (stages 10–11).

## Resolved since prior audit

- Capital gain bounded, LTV floor enforced, zoned stands reach NAV, lease notice/renewal/renegotiation live, advisory helpers correctly labelled — all cross-checked and closed (see `findings-and-fixes.md`).
- No CRP-specific NAV bucket exists in `computeNav` — confirmed as a documented design state, contributing to CRP-01 rather than a separate scoring defect.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | all structural traces and source arithmetic above |
| committed-artifact | scripted reference year (dated only; not used as proof) |
| runtime-probed | none |
| historical | prior LAND-A…E / CRP-B / L-01…L-06 leads cross-checked |
