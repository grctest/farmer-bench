# Stage 5 — Contract settlement

## Stage question

Does `settleEnergyContracts` run once per year, enforce the 40% floor at 8¢/kWh, and refuse a second settlement with `ALREADY_SETTLED` paying nothing?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | One entry. |
| Reachable | Pass | source-verified | Needs a site and an unsettled year. |
| Executed | Pass | source-verified | Synchronous mutation and ledger post. |
| Effective | Partial | source-verified | Floor non-monotonic (EN-WIN-02). |
| Observable | Pass | source-verified | `windMultiplier`, `contractedFloorShare`, `kwhGenerated`. |
| Settled & durable | Pass | source-verified | `lastSettledYearIndex`. |
| Repeatable | Pass | source-verified | Next year re-opens. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| 40% floor | `#ENERGY_CONTRACTED_FLOOR_SHARE` line 108 | source-verified | 0.4 (exported, not private). |
| 8¢ buy price | line 106; `power-system.ts` line 55 | source-verified | Engine constant. |
| Once per year | lines 773-785 | source-verified | Duplicate → `ALREADY_SETTLED`, no post. |
| Floor formula | lines 822-828 | source-verified | Non-monotonic at zero generation. |
| Revenue ledger | 845-857 | source-verified | Balanced. |

## Trace

`settle_energy_contracts` → season weather → `settleEnergyContracts` → `due` filter → wind kWh → export/contracted split → floor/max → ledger → stamps → `creditPowerExportMeter`.

## Source-verified specifics and gaps

- The once-per-year guard is correct.
- The non-monotonic floor is shared with solar: zero generation pays `0.4 × annualRevenue`, small positive generation pays ≈`0.2 × annualRevenue` and can pay less (EN-WIN-02).
- Manual-only: no Night caller settles energy (EN-WIN-05).
