# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`F42-02`, `M-42-3`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no repeated storage cycle executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Sale outlets share gates | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | SV |
| Both NAV bases returned | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_storage_status`.
- Night: market, agronomy, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Conditioning mechanics are live and connected to shrink and sale value. Whether conditioning beats early sale is unproven without a run, and the root-lot move unit bug can distort capacity decisions.
