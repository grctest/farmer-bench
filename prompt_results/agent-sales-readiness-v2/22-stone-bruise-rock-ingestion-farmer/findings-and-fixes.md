# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Posted rock repair does not match the published damage constant

- **Where:** `src/farmbench/engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS`
  (25,000) / `#rockIngestionOutcome` versus
  `src/farmbench/engine/crop-completion-harvest.ts#postHarvestLedger`
  (`repairCents = 8_500 * Math.max(1, stoneLoad ?? 1)`, gated by
  `roll < stoneDamageProbability(stoneLoad)`).
- **Observed:** `rockOutcome.damageCostCents` is used only as a `> 0` gate. The
  actual cash charge is 8,500-25,500 cents and only occurs on an additional
  seeded roll (10-30%), so an untrapped strike can report damage and charge
  nothing. The published constant implies a deterministic 25,000-cent bill.
- **Fix:** use `rockOutcome.damageCostCents` as the posted amount (optionally
  scaled by load), and either remove the second roll or return a `riskOnly`
  outcome with the probability so the readout is honest. Keep condition loss and
  downtime.

## F2 (Low) — Stone dockage is invisible as a named deduction

- **Where:** `tools/registry/logistics.ts` (`settle_elevator` ticket lines) /
  `engine/harvest.ts#HarvestReport`.
- **Observed:** stone is charged by reducing harvested quantity, so the ticket shows no `stone_dockage` line and the agent cannot attribute the missing bushels.
- **Fix:** stamp `stoneDockagePct` on the harvest report and expose it in field status and the harvest summary.

## F3 (Low) — No committed stony-vs-clean probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the mitigation payoff is source-derived but unrecorded.
- **Fix:** add a deterministic fixture with `stoneLoad: 3` and a rock trap engaged vs. not, asserting cash, condition and `readyTick`.

## Non-findings (checked, no defect)

- `stoneBruiseDockagePct` is called at harvest and reduces the minted quantity.
- `rockIngestionOutcome` is called at harvest and drives repair, condition and downtime.
- `applyHarvestDowntime` sets `outOfService`/`readyTick`, and the scheduler refuses the machine.
- Stone-pick passes reduce the load; an engaged rock trap zeroes the outcome.
- No caller-supplied price enters the harvest settlement.
