# Stage 12 — Profit, invariants and repeatability

**Question:** reconcile a fixed-seed 365-day season through quote → booking → penalty/honour → locked cost → drainage outcome → NAV, prove repeatability (pool reseeding, standing, quote stability) and that the drainage effect endures, and prove guard paths fail safely. Report technical support and economic viability separately.

**Verdict: Not verifiable at runtime (no probe authorized). Source analysis says the loop is technically supported but economically negative inside one 365-day season at reference rates as currently scored, unless it prevents a drown-out. Runtime success is not claimed.**

## Recorded parameters

Seed `tile-audit-2026` (declared, not executed) · ruleset `realism_v1` · opening `buildStartingState` (F-001, 40 ac, soil B, 10,000,000¢ cash, no tile) · horizon 365 days / 1,460 ticks.

## Evidence matrix

| Reconciliation step | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Quote is deterministic per seed/service/week/year | `contractor-capacity.ts#contractorWeekQuote` (pure seeded draws) | source-verified | Pass |
| Booking locks cost and persists terms | `hire-contractor.ts` booking branch; `contractor_booking` item | source-verified | Pass |
| Cancellation forfeits 25 % and −3 | `coop-system.ts#settleBookingForfeiture` | source-verified | Pass |
| Honour settles the locked cost and +2 | `coop-system.ts#settleDueContractorBookings` | source-verified | Pass (also when no tile was installed, TDI-H1) |
| Drainage outcome persists | `field.drainage` written by `installTile`; consumed by `tileDrainageForSoilWater` every agronomy tick | source-verified | Pass |
| Drainage endures across the year boundary | fields are not reset at year roll; annual condition decay and maintenance apply | source-verified | Pass |
| Pool reseeds for a second year | `contractorPoolCrewDays` keys the draw on `yearIndex` and `weekIndex` | source-verified | Pass (deterministic, not persisted) |
| Standing persists and is read back | `state.reputation.counterparties['contractor']` | source-verified | Pass |
| Quote history persists | no quote-history state exists; each read recomputes from the seed | source-verified | Not stored (recomputed deterministically) |
| Guard: week-38 starvation | `bookContractor` → `CONTRACTOR_UNAVAILABLE` + hint; no mutation besides a notice | source-verified | Pass |
| Guard: storm blowout | blowout state + repair order + `repair_tile`; no crash | source-verified | Pass |
| Guard: 0 % capacity | structured refusal; `contractorRate` throw never reached in live paths | source-verified | Pass |
| Guard: wrong phase | dispatcher `PHASE_NOT_ALLOWED` | source-verified | Pass |
| Guard: cancellation | 25 % penalty, −3, booking removed | source-verified | Pass |
| A 365-day run reaches terminal state without harness faults | not executed | not re-probed | Not verifiable |

## Economic reconciliation (source-derived, not a run)

Constants: `BASE_RATE_CENTS.tiling = 12_000`, ceiling 30,000¢/acre, `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre = 95_000`, maintenance `acres × 250¢/yr`, blowout repair `acres × 95_000 × 0.08` = 7,600¢/acre.

For the 40-acre opening field (`crewDays = 4`):

| Item | Off-peak (week 0, 100 % remaining) | Mid (50 % remaining) | Peak (0–45 % remaining) |
|---|---|---|---|
| Hire rate | 12,000¢/acre | 16,500¢/acre | 17,450–30,000¢/acre |
| Hire cost (40 ac) | 480,000¢ | 660,000¢ | 698,000–1,200,000¢ |
| Annual maintenance | 10,000¢ | 10,000¢ | 10,000¢ |
| Catalog/`install_tile` alternative | 3,800,000¢ | 3,800,000¢ | 3,800,000¢ |
| Blowout bill per hit | 304,000¢ | 304,000¢ | 304,000¢ |
| Nightly blowout probability (dry / 10 mm rain) | 1.8 % / 4.1 % | same | same |

- **Benefit bound.** Tile moves the waterlogging factor by up to 0.2 of the WFPS stress band (`drainedWaterloggingFactor` at reliefShare 1: 0.05/0.25). Assuming a gross crop value of ~70,000¢/acre ($700) and a physical-quality uplift of 0.05–0.2, the same-season benefit is 3,500–14,000¢/acre = 140,000–560,000¢ for 40 acres. Preventing a young-stand drown-out can save the whole stand (larger), but that is a tail event, not a guaranteed return.
- **Expected repair drag.** With ~2–4 %/night and prompt repair, 7–15 hits/year × 304,000¢ = 2,128,000–4,560,000¢ expected repair cost; with realistic repair downtime, 2–6 hits = 608,000–1,824,000¢. Either way it exceeds the 480,000–1,200,000¢ install.
- **NAV.** The tile asset contributes 0 to NAV (TDI-M4), so the scored result is cash out plus maintenance plus repairs minus any same-season crop cash the drainage enables.
- **Conclusion.** At reference rates, on the opening scenario, tiling is economically negative in a one-year scored run unless a prevented drown-out or a large yield save occurs. Peak-week hiring is strictly worse for in-season return because the benefit arrives after the crop year's cash flows. This does not establish profitability for any other seed or scenario.

## Repeatability

- The pool is a pure function of seed/service/week/year, so a second year reproduces a deterministic (different) strip; standing carries over and changes the adjusted view; the drainage effect persists in `field.drainage` and decays 0.015/yr on day 1.
- The opening farm has one field. After F-001 is tiled, a second tiling cycle needs another parcel (buy/lease) or a repair/blowout cycle; the entity is a one-time capital improvement per field, not a recurring service.
- No quote history is stored; determinism is the only reproducibility guarantee.

## Stage findings

- Technical support: **Partially functional** (see TDI-H1, TDI-M1–M4).
- Economic: **not viable in one season at reference rates as scored**, with the caveats above.
- No runtime probe was performed, so terminal-state and harness-fault claims remain unverified.
