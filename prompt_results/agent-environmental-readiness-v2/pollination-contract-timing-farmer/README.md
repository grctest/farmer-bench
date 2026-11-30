# Pollination-contract-timing farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

## Scope and evidence basis

Renewed 2026-11-30 by current-source trace for prompt 38. Narrow lens and scope are unchanged from the prompt. No live model provider invoked; fixed seed `--seed 1` is the persona's planning seed.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values below).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**Renewed 2026-11-30: profitable timing lens, GDD-projected offers, flowering-gated settlement and booking-fee fallback are resolved. 3 findings remain (2 Medium, 1 Low): free hive relocation on acceptance, GDD-derived offer IDs going stale, settlement basis missing from quality.**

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
