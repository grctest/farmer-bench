# 12 — Economics, invariants and repeatability

**Scope.** Reconcile a fixed-seed 365-day run through donations, standing
effects and forgone sale revenue into `postLedgerEntry`, `scoreFarmRun` and
`assertStateInvariants`; prove a second cycle is durable; separate technical
support from economic viability.

**Stage verdict: Partially functional — technical.** Economic viability is
**not established** (no fixed-seed run was executed).

## Fixed configuration (recorded, not executed)

- Seed: `workers-food-bank`; ruleset `standard`; opening `buildStartingState(catalog)`;
  horizon 365 days / 1,460 ticks.
- No `bun test`, no dispatcher probe, no live provider.

## Trace and reconciliation (static)

| Element | Exact source |
|---|---|
| Ledger | Product gift: no `postLedgerEntry`; cash gift: `applyCashLedger` → `postLedgerEntry` (`charity` debit / `cash` credit); `CHART_OF_ACCOUNTS` contains `charity` |
| Forgone revenue | Donation reduces `lot.valueCents` by the donated share (full lot → 0) and removes `quantity`; NAV follows `computeNav` → `zone-observability.ts#lotNavLines` |
| Standing gain in NAV | `scoring.ts#environmentalQualityBreakdown` subtracts `min(donatedPoints, standing)` before pricing at 400 c/point above the neutral 50; a donation therefore does not add `standingCents` |
| Score | `scoring.ts#scoreFarmRun` folds `computeNav` (holding) and `forcedLiquidationBreakdown` (forced); inventory haircut 0.85 in forced basis |
| Invariants | `assertStateInvariants` (per domain) includes `assertCommunity`, `assertFoodBankIntake`, `assertReputation`; `runTick` calls `assertStateInvariants` by default |
| Repeatability | `resetFoodBankIntake` keeps history/points so a second donation on the next day gets a new transfer id (same lot, new day) and the previous receipt remains durable; `assertFoodBankIntake` requires unique ids |
| Guard paths | Each refusal returns unchanged state (no ledger, no standing) — except FB-H1 (misclassified code) and FB-M3 (invariant crash at 10k) |

## Evidence matrix

| Claim | Class |
|---|---|
| A product gift is ledger-neutral | source-verified |
| Forgone value lowers NAV via inventory value | source-verified |
| Donated standing does not earn NAV | source-verified |
| Two consecutive cycles can both gain standing (different day ids) | source-verified |
| Invariants cover intake, community and reputation | source-verified |
| 365-day fixed-seed behaviour, terminal state, guard paths | **not re-probed** |
| Entity profitability from this outlet | **not established** — no seed run; and the outlet is NAV-neutral by design |

## Technical support vs economic result

- Technical support: **Partially functional** — loop wired, with FB-H1/H2 and
  FB-M1..M4 open.
- Economic result: **Not established.** Source analysis proves the outlet is
  not a cash generator (no posting, donated standing neutralised), but neither
  reference profitability nor one seed would establish outlet economics.

## Findings

FB-M3, FB-H1, FB-H2.
