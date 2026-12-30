# 09 — Profit, invariants and repeatability

**Stage verdict: partially functional** — the cash path reconciles in source and is durable across the year boundary, but one outage edge case and one NAV edge case remain; no runtime 365-day run was performed.

## Fixed-seed season reconciliation (source-derived arithmetic)

The persona configuration is fixed seed `farmbench-pe-audit-2026-12-29`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days (1,460 ticks). No run was executed; the numbers below are source-derived for a 10-acre solar site (`ENERGY_ECONOMICS.solar`, `ENERGY_METER_PROFILES.solar`), condition 100, installed in year 0.

| Step | Formula (source) | Value (example `seasonSolarMj = 4_800`) |
|---|---|---|
| Metered generation | `round(120 × 0.8 × 4 800 / 3.6 × 1)` | 128,000 kWh |
| Export share | `round(kwh × ENERGY_GRID_EXPORT_SHARE)` = `round(kwh × 0.5)` | 64,000 kWh |
| Contracted share | `kwh − exportKwh` | 64,000 kWh |
| Contracted revenue | `max(floor, contracted × 8)`; floor = `round(1 200 000 × 0.4 × 0.5)` = 240,000 | 512,000 c |
| Export credit | `round(64 000 × 8)` | 512,000 c |
| Season cash | contracted + export | 1,024,000 c = $10,240 |

`TOTAL cash` = `revenueCents` posted by `settleEnergyContracts` (512,000c) + `creditCents` posted by `settlePowerExport` (512,000c) — the export half never enters the contracted posting (`diversified-enterprises.ts:1186-1217`), so the two halves sum to the full season and no kWh is priced twice.

## Evidence matrix — invariants, NAV and repeatability

| Gate | Symbol / file | Evidence | Class |
|---|---|---|---|
| Cash posts once per site-year | `energySettlementOnceKey` (`diversified-enterprises.ts:537-542`), `postLedgerEntry`, `hasLedgerOnceKey` | Second call is `ALREADY_SETTLED` | source-verified |
| Export posts once per credit sequence | `powerExportSettlementOnceKey` (`power-system.ts:731-737`), `settlePowerExport` | Replayed key is a no-op; `lastExportSequence` records the paid credit | source-verified |
| Meter state is invariant-validated | `assertLeverageState`, `invariants-extra.ts:420-460` | Bounds on `exportMeterKwh`, `exportedKwh`, credits, `lastExportYearIndex` paired with `lastExportDay`, `lastExportSequence ≤ exportCreditSequence` | source-verified |
| Receivable priced into NAV | `computeNav`, `scoring.ts:908-910` (`exportReceivableCents = powerExportQuoteCents(state).creditCents` added to `receivables`) | Present — this corrects the prior caveat that the receivable was not in NAV | source-verified |
| Forced-liquidation NAV includes it | `FORCED_LIQUIDATION_HAIRCUTS.receivables = 1`, `scoring.ts:1172` | At par in both bases while the grid is up | source-verified |
| Receivable during an outage | `computeNav` uses the grid-gated `creditCents` (0 while `gridDown`) | The receivable vanishes from NAV during an outage though the meter is intact — **F-PE-03** | source-verified |
| Second year re-settlement | once key includes `yearIndex`; `lastSettledYearIndex` per site; `exportCreditSequence` monotonic | A year-1 settlement uses a fresh key and a higher credit sequence | source-verified |
| Meter and history persist across year boundary | `PowerState` fields on `FarmState.extendedSystems`; `clock.advancePhase` rolls `yearIndex` at day 365 night (`clock.ts:107-122`) | `exportedKwh`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay` survive the roll | source-verified |
| Year-end auto settlement | `settleEnergyAtYearEndNight`, `systems.ts:146-198` | The contract and the meter settle without a manual day-365 call | source-verified |
| Optional `availabilityFactor` bucket | `applyPowerAvailabilityBucket`, `power-system.ts:252-265`; `environmentalQualityBreakdown`, `scoring.ts:710-714`; `powerAvailabilityBucketEnabled`, `run-config.ts` | `bounded(undefined, 0, 1, 1) = 1` → `powerContinuityCents = 0` when the seam/flag is absent; the bucket is produced **only** on the opt-in path and priced only in the environmental-quality bucket | source-verified |
| Bucket parity invariant | `assertPowerAvailabilityParity`, `invariants-extra.ts:498-515` | Validates the derived factor only when the opt-in flag is on; no silent credit | source-verified |
| No live export-meter probe in the repo | `lifecycle-drivers-environmental.ts:1481-1490` — lane `54-net-metering-farmer` is declared a `proxyLens` that "never credits or settles the export meter" | Committed artifact; confirms an explicit gap in automated evidence | committed-artifact |

## Technical support vs economics (reported separately)

**Technical support (source-verified):**
- Every stage of the loop has a live caller: `settle_energy_contracts` / year-end Night → `settleEnergyContracts` → `creditPowerExportMeter` → `powerExportQuoteCents` → `settlePowerExport` → ledger → NAV → invariants.
- Control flow proves a full 365-day cycle can settle and re-settle in year 2 without harness faults; no code path throws on the normal settlement path.
- Open defects are the 4 Medium and 5 Low findings; none is a harness crash or a money mint.
- Runtime success is **not** claimed — no dispatcher probe was authorized or executed.

**Economics (source-derived only):**
- The export quote is linear in metered kWh at 8¢/kWh, so the tariff is a pass-through, not a margin engine. The entity cannot lose cash by settling, but the export revenue is bounded by the site's metered generation × 0.5.
- The contracted floor (40% of the catalog contract, scaled by the 50% non-export allocation) makes a weak solar year pay the floor on the contracted half; the export half still follows realized kWh. This is economically consistent, and no seed-level profitability claim is made.
- One seed, one 10-acre site, and a static tariff are insufficient to establish entity profitability; the technical and economic results are reported separately.

## Findings

- **F-PE-03 (Medium)** — receivable missing from NAV during an outage (grid-gated quote).
- **F-PE-04 (Medium)** — grid-down settlement silently drops the export share.
- **F-PE-05 (Medium)** — no export alert/deadline; balance missing from `get_enterprise_status`.

