# 04 — Forced treatment: does it condemn lots and dock standing?

## What the design says

`lat.md/livestock.md` (Apiary) and `lat.md/precision-agronomy.md` (pest
pressure and treatment timing) describe treatment guards that protect honey
lots and buyer standing. `forcedTreatmentCondemnsLot` /
`forcedTreatmentStandingHit` are the published operational-rule helpers for
when a mandatory treatment is applied over stored honey.

## What the code does (source-verified)

- `src/farmbench/engine/operational-rule-helpers.ts`:
  - `forcedTreatmentCondemnsLot(supersOn)` returns `supersOn` (`:94`).
  - `forcedTreatmentCondemnedKg(storedHoneyKg, supersOn)` returns the stored
    kilograms when supers are on, else 0 (`:42`).
  - `forcedTreatmentStandingHit()` returns `FORCED_TREATMENT_STANDING_HIT = 5`
    (`:34`, `:53`).
- `manageBeesTreat` (`:567`), force path:
  - settles `condemnedKg = force ? forcedTreatmentCondemnedKg(honeyKg, honeyKg > 0) : 0`
    (`:702`);
  - prices the condemned honey from the `honey_extracted` catalog at
    `round(condemnedLb * base_price)` and posts a `losses` / `inventory`
    shrinkage ledger entry (`:718-735`, `:786-800`);
  - zeroes `colony.honeyKg`, sets `chemicalResidueViolation` (`:762`),
    subtracts 5 from buyer standing (band → `watch` for a clean standing),
    stores `forcedTreatmentPenalty: 5` on the apiary seam;
  - still applies the normal knockdown, treatment state and 56-day withdrawal.
- `get_bee_treatment_guard` (`tools/livestock/bees.ts:23`) publishes
  `condemns`, `standingHit`, `honeySaleBlocked` and the enabling hint
  (`"manage_bees action:harvest honey before a forced treatment"`).
- `honeyResidueViolationActive` / `apiarySaleBlocked`
  (`src/farmbench/engine/food-safety.ts:1047`, `:1060`) freeze honey sale while
  any colony carries the residue flag. `clear_honey_residue`
  (`src/farmbench/tools/registry/food-safety-residue-lab.ts:458`) is the
  recovery route.

## Runtime probe (seed 1)

- Day 150, after harvest left 0.424 kg, `get_bee_treatment_guard` returned
  `{condemns: true, supersOn: true, standingHit: 5}`.
- `manage_bees action=treat force:true` returned `OK`:
  - `discardedHoneyKg 0.424`, `condemnedHoneyKg 0.424`,
    `condemnedValueCents 468`;
  - `standingHit 5`, buyer band `watch`;
  - `chemicalResidueViolation true`, `withdrawalDays 56`.
- Post-state guard: `inWithdrawal: true`, `withdrawalDaysRemaining: 56`,
  `honeySaleBlocked: true`.
- `sell_product` on the previously harvested clean lot then returned
  `HONEY_RESIDUE_VIOLATION` (`enablingTool: clear_honey_residue`) — the residue
  flag blocks **all** farm honey, not only the condemned colony/lot.
- With a forced treatment on an **empty** hive (`honeyKg = 0`): the guard
  predicted `condemns: false, standingHit: 0`, but the action still applied
  `standingHit: 5` and band `watch` (discarded 0, residue false).

**Verdict: forced treatment really condemns lots and docks standing; one
prediction/action mismatch remains.**

## What works

- Condemnation, residue flag, standing dock, ledger shrinkage and withdrawal
  all settle persisted state (not a notice-only path).
- The guard surfaces the consequence before the agent commits.

## What is broken or missing for an AI agent

1. **Forced treatment charges 5 standing even when no honey is condemned.**
   `manageBeesTreat` computes `const standingHit = force ? forcedTreatmentStandingHit() : 0`
   (`:717`) without checking `condemnedKg > 0`, while the guard predicts 0.
   A force-true call on an empty hive (or a day with no supers) still docks
   standing and writes a `forcedTreatmentPenalty` seam.
2. The residue hold is farm-wide (`apiarySaleBlocked` checks any colony), so a
   forced treatment on one hive blocks sale of clean honey already extracted
   from other hives. That is intentional as a food-safety hold, but the agent
   is not told the blast radius before the action; the guard only reports the
   single colony.
3. `clear_honey_residue` requires disposal plus a verified re-sample
   (persisted audit), not a caller flag. That path is sound but costly; the
   guard/report does not mention the recovery cost when warning about a forced
   treatment.

## Fixes

- In `manageBeesTreat` (`:717`), make the standing penalty conditional on the
  same predicate as condemnation:
  `const standingHit = force && condemnedKg > 0 ? forcedTreatmentStandingHit() : 0;`
  and only upsert the `forcedTreatmentPenalty` seam when `standingHit > 0`.
- In `get_bee_treatment_guard` / apiary alert, publish the farm-wide
  `honeySaleBlocked` consequence and the `clear_honey_residue` recovery tool
  before the forced treatment.
