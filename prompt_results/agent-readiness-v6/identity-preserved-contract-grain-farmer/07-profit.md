# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Pass (source) - premium/discount, protein grade and identity gates change cash |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) - NAV includes inventory, receivables, structures |
| Repeatable/economical | **Not established** - no 365-day contract year executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Scoring folds NAV twice (holding, forced) | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav` | SV |
| Premium caps and discount floors bound the upside | `#MAX_IP_PREMIUM_CENTS_PER_BU`, `#MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` | SV |
| The reference year is unprofitable on all published seeds and is not a contract-grain plan | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Tools: terminal `get_nav_breakdown`, `get_financial_report`.
- Night caller: finance + market systems.
- Persisted state: full `FarmState`.
- Observation: NAV bases labelled.
- Ledger/NAV: both bases; bankruptcy forces forced basis.
- Rejection/recovery: n/a.

## Assessment

The premium path is technically supported and the discount/cap arithmetic makes the downside bounded. Whether the premium exceeds seed, N, isolation, cleanout, compliance, storage and delivery costs is **not determined** by source or by the committed reference year. A second conforming and a failed-lot cycle remain untested at runtime.
