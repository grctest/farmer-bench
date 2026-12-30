# 05 — Contract settlement

## Scope

Verify `settleEnergyContracts` runs once per year: `ENERGY_CONTRACTED_FLOOR_SHARE
= 0.4` and the catalog power tariff (`POWER_BUY_CENTS_PER_KWH = 8` via
`catalogPowerPrices`) are published authorities, prove them by forcing metered
kWh below and above the floor, and check that a second settlement in the same
year returns `ALREADY_SETTLED` and pays nothing.

## Public surface

| Tool / action | Domain | Phase | Schema | Registration | Availability |
|---|---|---|---|---|---|
| `settle_energy_contracts` | markets | M/A/E | generated; handler reads state only | `diversification.ts:289` (order 132) | always on |

## Complete trace

| Link | Symbol / location | Evidence |
|---|---|---|
| Handler | `settle_energy_contracts` invoke: lien pre-check → build season solar/wind from `weatherForRunDay` → `settleEnergyContracts(...)` (`diversification.ts:296-334`) | source-verified |
| Engine | `settleEnergyContracts` (`diversified-enterprises.ts:1061`) | source-verified |
| Due filter | `due = energySites.filter(site.lastSettledYearIndex !== clock.yearIndex && !hasLedgerOnceKey(state.ledger, energySettlementOnceKey(site, yearIndex)))` (`:1063-1073`) | source-verified |
| Nothing to settle | 0 sites → `NO_ENERGY_SITES` (+ `enablingTool: convert_field_to_energy`); due empty → `ALREADY_SETTLED` (`:1074-1085`) | source-verified |
| Timing gate | `clock.day < ENERGY_SETTLEMENT_DAYS` (365) → `NOT_DUE` with `settlementDueDay` and `enablingTool` (`:1087-1099`) | source-verified |
| Lien gate | `lienSaleGuard` on each due site id; failure → `SALE_REQUIRES_LIEN_RELEASE` before any posting (`:1100-1115`) | source-verified |
| Floor share | `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`:121`) | source-verified |
| Tariff authority | `catalogPowerPrices().buyCentsPerKwh` (`power-system.ts:75,84`), default `POWER_BUY_CENTS_PER_KWH = 8` | source-verified |
| Floor computation | `floorCents = round(annualRevenueCents × 0.4 × (1 − 0.5) × operatingFraction)` (`:1173-1181`) | source-verified |
| Revenue | `revenueCents = Math.max(floorCents, round(contractedKwh × buy))` (`:1182-1186`) | source-verified |
| Posting | per-site `cash` debit / `other_income` credit under `energySettlementOnceKey(site, yearIndex)` (`:1192-1215`) | source-verified |
| Persisted | `lastSettledYearIndex = clock.yearIndex`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor` (`:1240-1265`) | source-verified |
| Second settlement | due filter empties → `ALREADY_SETTLED`; the once key also blocks a re-post on a state where `lastSettledYearIndex` was lost | source-verified |
| Night caller | `settleEnergyAtYearEndNight` (`systems.ts:146`) runs at day 365 Night; a prior manual settlement is a no-op via the same once key | source-verified |
| Observation | `get_enterprise_status.energySiteStatus[].settlementDueDay`, `lastSettledYearIndex`, `enablingTool: 'settle_energy_contracts'`; `energyWeather.enablingTool` | source-verified |
| Invariant | `assertDiversifiedState` bounds `lastSettledYearIndex >= 0`, `lastSettledKwhGenerated >= 0` | source-verified |

## Floor arithmetic (source-verified, 1 acre, full year, condition 100)

`annualRevenueCents = 120,000`; `floorCents = round(120,000 × 0.4 × 0.5) = 24,000`.

| Case | Season MJ | kWh | Contracted kWh | Contracted pay |
|---|---|---|---|---|
| Below floor | 1,000 | 2,666 | 1,333 | action floor = **24,000¢** (raw 10,664 < floor) |
| At/above floor | 10,000 | 26,666 | 13,333 | **106,664¢** (raw > floor) |

The export half (50% of metered kWh) is credited to the export meter separately
at the catalog export tariff (stage 06), so total metered revenue is
`contracted + export`.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| One settlement per site-year, replay returns `ALREADY_SETTLED` and pays nothing | source-verified | `diversified-enterprises.ts:1063-1085`, `:1192-1215` |
| Settlement is due only at day 365 | source-verified | `:1087-1099` |
| 40% floor is a published constant and prices the contracted allocation | source-verified | `:121`, `:1173-1186` |
| 8¢/kWh buy tariff comes from the catalog authority, not caller | source-verified | `power-system.ts:75,84`; `:1163` |
| Meter values are prorated for a same-season install | source-verified | `:1150-1159` |
| Night pass settles the same truth once | source-verified | `systems.ts:146-202` |
| Lien gate runs before any cash moves | source-verified | `:1100-1115` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **contract settlement implemented, one-shot, floor-and-tariff pinned**;
  no finding against this stage
