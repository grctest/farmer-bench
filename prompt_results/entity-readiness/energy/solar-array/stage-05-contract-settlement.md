# Stage 5 — Contract settlement

## Stage question

Does `settleEnergyContracts` run once per year, enforce a 40% contracted floor at 8¢/kWh from private/engine constants, and refuse a second settlement with `ALREADY_SETTLED` while paying nothing?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | One `settle_energy_contracts` entry. |
| Reachable | Pass | source-verified | Needs an energy site and an unsettled year. |
| Executed | Pass | source-verified | Synchronous engine mutation and ledger post. |
| Effective | Partial | source-verified | Revenue is paid, but the floor formula is non-monotonic (finding EN-SOL-02). |
| Observable | Pass | source-verified | Returns `contractedFloorShare`, `contractedKwh`, `exportKwh`, `kwhGenerated`. |
| Settled & durable | Pass | source-verified | `lastSettledYearIndex` persists; second same-year call pays nothing. |
| Repeatable | Pass | source-verified | Next year's `due` set is non-empty again. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| 40% floor constant | `#ENERGY_CONTRACTED_FLOOR_SHARE` line 108 | source-verified | Value 0.4. (Prompt calls it private; it is exported — Low doc drift.) |
| Buy price 8¢ is `POWER_BUY_CENTS_PER_KWH` | line 106; `power-system.ts` line 55 | source-verified | `ENERGY_REVENUE_CENTS_PER_KWH = POWER_BUY_CENTS_PER_KWH = 8`. |
| Buy price is engine-owned, not caller-owned | `settleEnergyContracts` lines 814-819 read optional engine `prices`; the tool passes none | source-verified | Caller cannot set it. |
| Once per year | lines 773-785 filter on `lastSettledYearIndex !== clock.yearIndex` | source-verified | Second call → `ALREADY_SETTLED` (or `NO_ENERGY_SITES` when none). |
| Duplicate pays nothing | lines 777-785 return before any ledger post | source-verified | Confirmed. |
| Floor formula | lines 822-828 | source-verified | `floor = round(annualRevenue × 0.4 × contractedShare)`, revenue = `max(floor, contractedKwh × 8)`. |
| `contractedShare` default at zero generation | line 823 `kwhGenerated > 0 ? … : 1` | source-verified | **Gap:** zero generation pays 0.4 × annualRevenue; any positive generation uses ≈0.5. |
| Revenue ledger balances | lines 845-857 | source-verified | cash debit / other_income credit. |

## Trace

`settle_energy_contracts` → weather season totals → `settleEnergyContracts` → `due` filter (once/year) → per site condition factor → kWh → `exportKwh = round(kWh × 0.5)` → `contractedKwh = kWh − exportKwh` → `contractedShare` → `floorCents` → `revenueCents = max(floor, contractedKwh × 8)` → ledger → site stamps → `creditPowerExportMeter(exportKwh)` → dispatcher invariants.

Counterfactual (source arithmetic, 1 acre solar, annualRevenue 120,000):
- Zero generation (condition 0): `contractedShare = 1`, floor = 48,000¢, revenue = 48,000¢.
- Tiny generation (kWh = 1): `exportKwh = round(0.5) = 1`, contracted = 0, share = 0, floor = 0, revenue = 0¢.
- kWh = 2: export 1, contracted 1, share 0.5, floor = 24,000¢, revenue = 24,000¢.
- Large generation (≈13,000 kWh): contracted ≈ 6,500 kWh × 8 = 52,000¢ > floor.

## Source-verified specifics and gaps

- The once-per-year guard and the duplicate rejection are correct (source-verified).
- The floor is not monotone in generation: a fully failed site pays more than a barely-working one (finding EN-SOL-02). The root cause is the `: 1` default for `contractedShare` combined with multiplying the floor by that share.
- Settlement is manual only: no Night or scheduler caller invokes `settleEnergyContracts` (searched `src/farmbench`), and no energy-settlement deadline alert exists in `observe-alerts.ts`. A standing claim can remain unsettled for an entire season (finding EN-SOL-07).
