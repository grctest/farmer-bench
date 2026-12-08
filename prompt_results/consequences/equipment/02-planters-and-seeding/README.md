# Consequence audit — planters and seeding

Scope: `planter_8row`, `planter_16row`, `potato_planter_4row`; shared seed,
tractor, field and finance systems only as coupling paths.

## Run identity

Seed 1 (repeat 2, 3), ruleset standard, opening scenario "standard diversified
farm", observability full, livestock detail herd, perturbation baseline,
difficulty standard, stance pragmatist, horizon 365 days (730 for year-boundary
claims). **Runtime not re-probed.**

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional**.

Enhancement pass: 3 findings re-derived - 2 confirmed, 0 corrected, 1
invalidated (FB-EQ02-01: the contamination reader and exit gate now exist), 1
new (NEW-01: no producer stamps `SeedLotState.contamination` and the exit gate
has no outlet caller). Runtime was not re-probed.

Technical support: planting is reachable and stateful. Planter calibration
overdue drives a 12% population error notice and an uneven-emergence penalty
(`planterSeedErrorPct`, `unevenEmergencePenaltyPct`), the planter enters the same
wear/breakdown/repair loop as tractors, and seed-lot planting eligibility is
enforced at order time (`seedLotPlantingEligibility`). Planting windows, frost
stand failure, crusting emergence loss and replant triggers all exist as named
functions.

Economic result: the contamination consequence advertised by the prompt and by
`lat.md/machinery-labor.md` is only half live. `seedLotContaminationShare` now
feeds `seedLotEstablishmentFactor` at planting (`crop-completion.ts:256`, callers
`:852` and `crop-zone-commit.ts:267`), and `seedLotExitGate` exists
(`crop-completion.ts:305`), but no game path ever stamps
`SeedLotState.contamination` and the exit gate has no outlet caller (NEW-01).
Seed contamination therefore still cannot arise end-to-end.

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

## Coverage caveats

- `planter_8row` is in the opening fleet; `planter_16row` and
  `potato_planter_4row` are catalog-only (purchase; lead 21 / 28 days).
- I verified the calibration, machinery-loop and seed-eligibility paths; I did
  not re-read every line of `crop-completion.ts` or `timing-curves.ts`.
