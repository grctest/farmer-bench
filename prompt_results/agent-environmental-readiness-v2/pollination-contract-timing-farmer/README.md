# Pollination-contract-timing farmer — audit index (current-source re-run)

## Scope and evidence basis

Re-run of prompt 38 against current source at HEAD `b170effb`. Narrow lens: rental windows and actual crop flowering must align or settlement collapses to a booking fee; does it work end-to-end through the public tool surface over a fixed-seed 365-day season (`--seed 1`)? Crop/marketing trees are in scope only as pollination targets.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values below).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**WORKS WITH BOOKING/ID GAPS.** The headline gap from the original audit — offers following a generic nectar window so a contract could settle at full fee without flowering — is **fixed**: `pollinationOffers` projects crop bloom from GDD, and settlement requires real flowering overlap via `stageForGdd` with a 25% booking-fee fallback. Remaining issues are that acceptance silently relocates hives without charging the move, offer IDs embed mutable GDD-derived days, and the settlement basis is missing from `get_apiary_quality`.

**Current open finding count: 3** (2 MEDIUM, 1 LOW). Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Offers/contracts/field bloom visible; settlement basis absent from quality tool. |
| 2. Offer generation | [stage-2-offer-generation.md](stage-2-offer-generation.md) | GDD-projected crop bloom windows; nectar fallback only without fields. |
| 3. Acceptance | [stage-3-acceptance.md](stage-3-acceptance.md) | Contract tracked; hive assignment bypasses move cost/briefing. |
| 4. Timing alignment | [stage-4-timing-alignment.md](stage-4-timing-alignment.md) | `stageForGdd` consulted; overlap counted. Works. |
| 5. Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Full fee only with live flowering delivery. Works. |
| 6. Booking-fee fallback | [stage-6-booking-fee-fallback.md](stage-6-booking-fee-fallback.md) | `POLLINATION_BOOKING_FEE_SHARE=0.25` applied. Works. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed `timed` vs `missed` lens exists (priced proxy). |

## Previously reported, now resolved (no longer reproducing)

- **No profitable fixed-seed timing season** — resolved: `lotLens('pollination-contract-timing-farmer','timed','missed')` at `lifecycle-drivers-environmental.ts:914-920`. `committed-artifact`.
- **Offers always follow a generic nectar window** — resolved: `pollinationOffers` builds GDD-projected crop bloom windows (`registry-apiary-contracts.ts:79-143,184-199`); nectar fallback only when no field stand exists (`:202-215`). `source-verified`.
- **Full fee without flowering** — resolved: settlement requires `flowering` and `bloomOverlapDays > 0` (`bees.ts:1468-1491`). `source-verified`.
