# Stage 7 — Profit

## Intended behavior

`README.md` frames FarmBench as a long-horizon benchmark whose published scripted year is not reliably profitable, and `[[scoring#NAV and outcomes]]` plus `[[agent-readiness#Final remediation pass (current implemented state)]]` set the expectation: a viable persona should reward discipline and punish gaps through product and health, while the remaining open item is fixed-cost/yield calibration needing external data. The chore-steward hypothesis is that a cheap, disciplined chore routine can be an economical edge because it changes litter, eggs and check stamps rather than growth curves.

## What works now

- Chore costs settle through the double-entry ledger and reduce cash immediately (`src/farmbench/engine/species-husbandry.ts:162-191`), so profit accounting sees them (`[[finance#Ledger]]`).
- The product path closes: collected egg units become an inventory lot via `manage_livestock action=collect` and sell at the catalog price through `sell_product` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:145-255`). Seed-1 probe with feed/water: 224 eggs sold for 6,203 cents.
- Predator control is a real economic lever: a 60,000c `guardian_dog` control cut probed nightly kill risk by ~55%, protecting head count and future product.
- No crash, no-op or dead route was found in any chore, registration, status, predation or sale call during the probes; the 4-phase clock advanced exactly as documented over multiple days.

## What is broken or missing now

- **Chores are not economical (SC-01).** On a fed 60-hen flock, night accrual supplies ~51 eggs/day for free; the 700c `collect_eggs` chore adds ~5 eggs (~130c). Four paid collections cost 2,800c for ~530c of marginal revenue. The other five chores have no revenue path at all — their only mechanical effect is a small `healthPct` bump that is capped away when health is 100 and overwhelmed by ~18/day starvation when it is not.
- **Gaps are not punished.** There is no species-chore night pass (SC-05), missing brooder/litter/hoof/parasite/walk chores never enter `careStatus` neglect reasons (SC-04), and `litterConditionPct` never decays. A chore-perfect run and a chore-free run differ only by the cash spent and the handful of egg units added.
- **The persona is orthogonal to survival.** A chore-only agent that does not also perform the free `husbandry_task feed`/`water` duties watches health fall 100 → 46 in three seed-1 days; the profitable egg path in the probe only worked once feed/water were supplied. Chore discipline therefore cannot rescue a neglected herd.
- **Broader profitability remains externally constrained.** `[[agent-readiness#Final remediation pass (current implemented state)]]` and `[[agent-readiness#V2 re-analysis (current implemented state)]]` record that fixed-cost/yield calibration leaves every reference seed ~$50k in the red with no profitability floor. This audit did not re-derive the whole-year NAV, but nothing in the species-chore seam changes that conclusion. Resolving it needs economic data or a product decision, not a local code fix.

## Fixes

1. Re-price or rescale `collect_eggs` (SC-01 fix) and give the non-egg chores an economic consequence — e.g. litter/brooder condition feeding health and mortality, hoof/parasite checks reducing lameness/disease loss, walks maintaining predator-control efficacy (SC-02/SC-03). Then re-run a seed-1 year comparing chore-perfect against chore-free runs; the delta should be positive.
2. Add missed-chore penalties at Night (SC-05) and route chore stamps into `careStatus` (SC-04), so gaps are punished through health and neglect rather than being free.
3. Surface a chore cost/benefit summary in `get_species_status` (spend to date, eggs credited, health effect) so the persona can evaluate whether its edge is paying.
4. Treat the fixed-cost/yield calibration and profitability floor as a separate, externally-gated program item; do not paper over it with arbitrary constants in the chore module.
