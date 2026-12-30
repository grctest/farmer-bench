# 8. Profit, invariants and repeatability

## Verdict

**Partially functional** — the loop settles and persists correctly, but the economics of crow control do not close: the recommended purchase can never repay on the modelled damage path.

## Evidence matrix

| Claim | Finding | Source | Evidence class |
|---|---|---|---|
| Control cost | 3,400 c/acre (netting) | `wildlife.ts:143` | source-verified |
| Maximum daily crow damage | 0.025 × 1 = 2.5% of that day's quality | `wildlife.ts:614–616` | source-verified |
| Daily quality exponent | corn pest sensitivity 0.15 (soybean 0.22) | `phenology.ts#CROP_STRESS_WEIGHTS` | source-verified |
| Maximum season loss (corn, p = 1 on all crow days) | `1 − (1 − 0.025)^0.15` = 0.379% = 379 c/acre | arithmetic | source-verified |
| Maximum season loss (soybean) | `1 − (1 − 0.025)^0.22` = 0.555% = 555 c/acre | arithmetic | source-verified |
| Published threshold | 0.27 (from the 0.18 cap) | stage 3 | source-verified |
| Net benefit implied by the guard | 12,600 − 3,400 = +9,200 c/acre | `wildlife.ts:470–480` | source-verified |
| Net benefit on the live damage path | ≈ −3,021 to −3,195 c/acre per treated acre (cost 3,400 vs ≤379/555 avoided) | arithmetic | source-verified |
| Second season | pressure keys on `yearIndex`, controls on `(yearIndex − installedYearIndex) × 365` | `wildlife.ts:245,372` | source-verified |
| Persistence across tick | `agronomy.ts` spreads `...field`, keeping `wildlife` | `agronomy.ts:1513` | source-verified |
| Invariants | caps, control id, installed day 1..365, observation day and value bounds | `invariants-extra.ts:618–648` | source-verified |
| Ledger once | `postLedgerEntry` balanced; no `onceKey`, but duplicate/cap gates and idempotent read paths prevent double charge | `wildlife.ts:803–829` | source-verified |
| NAV | expense account `crop_protection` is type `expense`; cash falls by the cost | `ledger.ts:94` | source-verified |

## Trace

- **Settle**: `installWildlifeControl` and the scouting handler both post `debit crop_protection / credit cash`; `finance.cashCents` is recomputed from the ledger.
- **NAV**: no asset is created; the expense reduces operating NAV by the control cost.
- **Scoring**: damage reduces the harvested lot quantity via `cumulativeQuality`; no separate wildlife line in harvest summaries (`lat.md/precision-agronomy.md` notes `HarvestSummaryRecord` has no damage column).
- **Durability**: `field.wildlife` survives every tick (field spread), every phase and the year boundary; invariants re-validate on Night close.
- **Repeatability**: same seed reproduces the same pressure in a second season; controls persist by ordinal arithmetic.

## Economic reconciliation (fixed seed `crow-audit-365`, realism_v1, standard, 365 d, corn)

| Line | Cents/acre |
|---|---:|
| Untreated max season loss (crow, p = 1, 161 days) | 379 |
| Untreated expected loss (triangular band mean 0.313, uniform mean 0.5, floor 0.27) | < 50 |
| Netting cost | 3,400 |
| Guard's claimed preventable loss | 12,600 |
| Actual net benefit of following the guard | ≈ −3,050 |

## Findings

- **WLD-CROW-01 (High)**: the technical loop is sound but the economics invert — following the guard destroys value for every seed, because the threshold prices an annual cap that the daily path never reaches.
- **WLD-CROW-05 (Medium)**: on sunflower, netting can pay back through the separate bird-exposure channel (up to 30%) even when seeded crow pressure is 0; that channel is decoupled from the crow profile.
