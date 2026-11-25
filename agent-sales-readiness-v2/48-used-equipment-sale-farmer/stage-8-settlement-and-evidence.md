# Stage 8 — Settlement and evidence

A fixed-seed 365-day artifact exists and now publishes a machinery auction mechanic scenario, but it settles through the auction path and shows a large loss; no artifact exercises `sell_machine` or a profitable equipment-trading season.

## What works

- `docs/reference/scripted-year-baseline.json` publishes `machinery_resale_auction` with seed 1, `profitCents:-363522`, `ledgerBalanced:true` and tool codes for `list_machine_auction`/`settle_machine_auction`; the driver steps are at `src/farmbench/runner/scripted.ts:1139-1155`.
- Main-year figures are −470,673¢ (seed 1, unprofitable), +883,993¢ and +1,511,275¢ (seeds 2/3, profitable), with published flags checked bidirectionally by `scripts/check-reference-year.ts` ([[lat.md/validity-evidence#Baselines]]).
- Anti-mint intent is encoded in `machineFlipBot`/`transaction-friction.ts` (`src/farmbench/validity/exploits.ts`), so the loss-making resale is a deliberate policy, not a bug. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## What is broken or missing for an AI agent

- **Wrong path.** `scripted.ts:1143-1152` uses the auction tools; no mechanic scenario calls `sell_machine`, so the primary used-equipment sale path has no committed 365-day evidence.
- **No profitable band.** The only published machinery sale scenario loses 363,522¢, confirming the persona cannot "turn a profit" through resale as currently designed.
- **Doc drift.** `README.md:3` and `lat.md/validity-evidence.md:11` quote different profit figures than the JSON.

## How to fix

- Add a `used_equipment_sale` mechanic scenario calling `buy_machine`, `repair_machine` and `sell_machine`, publishing cash delta, equipment ledger, machinery NAV and disposal gain/loss with `ledgerBalanced:true`.
- Decide product intent on profitability (Stage 2) and publish a target band; reconcile baseline prose with the committed JSON.

## Evidence

Artifact: `docs/reference/scripted-year-baseline.json` attempts + `mechanicScenarios`; `src/farmbench/runner/scripted.ts:1139-1155`; `README.md:3`; `lat.md/validity-evidence.md:11`. Runtime probe unavailable (F-08).
