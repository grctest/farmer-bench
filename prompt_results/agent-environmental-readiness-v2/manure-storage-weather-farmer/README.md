# Manure storage weather audit

Prompt: `prompts/environmental-prompts/59-manure-storage-weather-farmer.md`.
Lens: pit/lagoon/stockpile fill, winter-spread bans, overflow, haul export and finished-compost application settle real cash and nutrient value.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** Manure is simulated as stored matter, not a notice: facilities carry real capacity and level, the Night pass fills from the herd-pool delta, overflow posts a real fine, export prices freight and mints an already-settled lot that bulk sale retires without a second credit, and applications draw the same kilograms once from both the herd pool and storage. MMP cadence is state-derived and its late penalty is posted by a Night sweep. The main defects are that the compost winter/setback gates are soft penalties applied after the amendment has already been charged, and turn labour is only accrued (not settled) until the windrow cures.

> Enhancement pass: confirmed 7, corrected 1 (F-59-05 wording), invalidated 0, new 0. All eight findings reproduce in current source; no severity changed. See [findings-and-fixes.md](findings-and-fixes.md).

## Technical vs economic result

- **Technical:** exposed, reachable, executes and persists across all five stages. The mass ledger reconciles to storage (`filled - clampLoss - applied - hauled - windrowFeed`).
- **Economic:** real cash flows (registration capital, freight, sale revenue, overflow fines, cure labour, MMP penalties) and real nutrient value returned to soil. A winter compost application is economically punished but not blocked, so the agent can still make a loss-making choice.

## Document index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-accrual-single-debit.md](stage-2-accrual-single-debit.md)
- [stage-3-night-effects.md](stage-3-night-effects.md)
- [stage-4-compost-gates.md](stage-4-compost-gates.md)
- [stage-5-export.md](stage-5-export.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; claims are source-verified (file:line) or static arithmetic.
