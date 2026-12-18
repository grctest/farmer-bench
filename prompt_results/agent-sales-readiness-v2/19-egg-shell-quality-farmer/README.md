# Egg shell quality and housing guide premium — agent-readiness audit

**Lens:** shell quality scales egg revenue while a guide-matrix premium may never
reach price. **Persona:** an AI agent running one fixed-seed (`--seed 1`)
365-day season through the public tool surface, managing housing/ranging,
checking shell quality before marketing eggs, and verifying that better shells
and guide-compliant housing increase cash received.

**Verdict: READY-WITH-GAPS.** The egg sale path is real and settles: catalog
base price → canonical grade haircut → shell multiplier → housing premium →
welfare/certification stages → balanced ledger posting to cash (or receivables
for a processor pickup). The housing egg premium is live (1.12× free-range).
The gaps are that shell quality is nearly static over one season (its B-grade
tier is arithmetically unreachable), the shell multiplier is priced over
unrelated stored lots and flocks, the egg grade is discounted twice, pasture
housing is paid the free-range premium the guide does not grant it, and the
committed "egg shell quality" persona counterfactual is actually a corn sale.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Shell quality is observed, but not by `get_herd_status`, and no readout publishes egg sale terms. |
| 2 | Shell quality | [02-shell-quality.md](02-shell-quality.md) | `eggShellQualityMultiplier` reaches posted revenue; its inputs are mostly constant and cross-scoped. |
| 3 | Grade multiplier | [03-grade-multiplier.md](03-grade-multiplier.md) | Egg grade is consumed through `GRADE_DISCOUNTS`, not `gradeMultiplier`, and is discounted twice. |
| 4 | Housing guide | [04-housing-guide.md](04-housing-guide.md) | Egg premium and welfare points are live; the rest of the matrix has no consumer. |
| 5 | Range premium | [05-range-premium.md](05-range-premium.md) | `RANGE_EGG_PREMIUM_PCT` has no production caller; the live premium uses `eggPremiumMultiplierFor`. |
| 6 | Public sale | [06-public-sale.md](06-public-sale.md) | `sell_product` settles the engine quote and rejects caller prices. |
| 7 | Quality payoff | [07-quality-payoff.md](07-quality-payoff.md) | Shell 96 vs 100 is ~4% quantity + 4% price; broken-shell loss is a separate, real path. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash/NAV land; buyer standing is write-only for egg price; no seed-1 season artifact. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Evidence labels

- **source-verified** — read in this checkout (`src/`, `lat.md/`, catalog data).
- **committed-artifact** — a committed repository artifact (`docs/reference/scripted-year-baseline.json`).
- **runtime-probed** — executed here with Bun: a `--seed 1` `farmbench play` dispatcher probe and a pure-helper probe. No test suite was run (operator constraint).

## Probe summary

`--seed 1` play probe (`register` → `create_housing freerange` → `move_herd`
→ `feed`): all four returned `OK`; the flock reported `shellQualityPct: 100`
and housing `freerange` / `shelterKind: open` / `welfareHousingPoints: 20`.
`get_herd_status` returned no poultry batch, shell-quality or egg-lay field.
A `day` advance followed by `collect` returned `INSUFFICIENT_INVENTORY`
because the opening flock had zero drinkable water (`WATER_EMPTY` on fill), so a
full egg sale could not be completed in the probe without first running the
water-ops loop.

Pure-helper probe: `eggShellQualityMultiplier` = 1.0 / 0.96 / 0.8 / 0.6 at
shell 100 / 96 / 80 / 60; a stored grade-B lot floors a 100%-shell flock to
0.6. `eggHousingPremiumMultiplier` = 1.12 free-range, 1.12 pasture, 1.0
confinement. `RANGE_EGG_PREMIUM_PCT` = `0.1200000000000001`.
