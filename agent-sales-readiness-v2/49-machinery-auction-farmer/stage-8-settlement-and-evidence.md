# Stage 8 — Settlement and evidence

A fixed-seed 365-day artifact now publishes a machinery auction mechanic scenario with a balanced ledger, but it shows a large loss and does not exercise reserve failure, relist or the observation estimate.

## What works

- `docs/reference/scripted-year-baseline.json` publishes `machinery_resale_auction` with seed 1, `profitCents:-363522`, `ledgerBalanced:true` and `toolCodes` for `list_machine_auction`/`settle_machine_auction`; driver steps are at `src/farmbench/runner/scripted.ts:1139-1155`.
- Main-year figures are −470,673¢ (seed 1, unprofitable) and +883,993¢ / +1,511,275¢ (seeds 2/3, profitable), with flags checked bidirectionally by `scripts/check-reference-year.ts` ([[lat.md/validity-evidence#Baselines]]).
- Anti-mint policy is enforced by `machineFlipBot` and transaction-friction tests ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]), so a loss on immediate resale is expected.

## What is broken or missing for an AI agent

- **No reserve-failure/relist scenario.** The published scenario sets no reserve, so `not_sold`, `NEEDS_RELIST` and the 7,500¢ fee have no committed 365-day evidence.
- **No profitable auction band.** The only auction scenario loses 363,522¢, so the persona has no published target to beat.
- **Doc drift.** `README.md:3` and `lat.md/validity-evidence.md:11` quote figures that differ from the JSON.

## How to fix

- Add a `machinery_auction_relist` mechanic scenario that lists with a doomed reserve, settles to `not_sold`, pays the relist fee and finally sells, publishing opening/terminal cash, NAV, `relistCostCents` and a balanced ledger.
- Decide a profitable auction band (or document the loss as policy) and reconcile baseline prose with the JSON.

## Evidence

Artifact: `docs/reference/scripted-year-baseline.json` attempts + `mechanicScenarios`; `src/farmbench/runner/scripted.ts:1139-1155`; `README.md:3`; `lat.md/validity-evidence.md:11`. Runtime probe unavailable (F-07).
