# Stage 5 — Treatment

## Contract from the docs

- `lat.md/precision-agronomy.md#Vertebrate pests`: `installWildlifeControl`
  "charges the ledger, refuses duplicate active controls, and enforces
  target-only payback by default in the public tool (`advisoryOnly` overrides
  for research)", while `controlEfficacy` decays and expires it.
- `lat.md/precision-agronomy.md#Pest pressure`: `spray_field` is the chemical
  treatment path, gated on a fresh scouting read and its economic threshold.

## Code path verified (live-caller chains)

- `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:31`) posts a
  `crop_protection` / `cash` ledger entry for `scoutingCostCents(field.acres)`
  (`src/farmbench/engine/wildlife.ts` via `scout_wildlife` body) only after a
  non-zero observation is recorded.
- `install_wildlife_control` (`tools/registry/wildlife.ts:134`) →
  `installWildlifeControl` (`engine/wildlife.ts:752`): validates field/control,
  refuses active duplicates and over-cap, checks cash, computes
  `wildlifeTreatmentDecision`, honours `requireEconomicPayback`, posts
  `crop_protection` debit / `cash` credit, appends the `WildlifeControlRecord`,
  returns the catalogue and decision numbers.
- `spray_field` (`tools/registry/field-work.ts:348`) → `sprayThresholdBlock`
  (`tools/registry/field-work-resistance.ts:118`) → `createSprayWorkOrder`.
  `spray_field` carries no wild-side effect; it is the crop-pest treatment path
  (wildlife is controlled with `install_wildlife_control` only).
- `controlEfficacy` (`engine/wildlife.ts:363`) decays efficacy by
  `habituationPerDay` and expires after `persistenceDays`.

## What works (seed 1 evidence, `probes/probe-03-dispatcher-loop.seed1.out`)

- `scout_wildlife` — `code: OK`, `costCents: 2500`, `cashDelta: -2500`,
  `ledgerDelta: 1`, `damageModelActivated: true`, noisy values recorded on
  `field.wildlife.observations`.
- `get_wildlife_status` (fresh) — returns noisy `observedPressure: 0.3`,
  `fieldDamageFactor: 0.973` and per-control recommendations with
  `treat`/`economicThreshold`/`netBenefitCents`.
- `install_wildlife_control` bird_netting — `code: OK`, `costCents: 136000`
  (`3400 × 40 ac`), `cashDelta: -136000`, one ledger posting
  (`crop_protection` debit 136000 / `cash` credit 136000, memo
  "Wildlife control: Bird netting"), `controlCount` 0 → 1, `controlId: WC-001`.
- The control really changes settlement: `fieldDamageFactor` 0.973 → 0.985
  (`probe-03`), 0.973 → 0.977 at the day-110 engine check (`probe-05`).
- Guards: a repeat `bird_netting` is refused with `DUPLICATE_CONTROL`; below-
  threshold `deer_fence` is refused with `BELOW_ECONOMIC_THRESHOLD` before any
  cash moves; `advisoryOnly: true` lets it through with
  `economicPayback: false, economicPaybackAdvisoryOnly: true`.
- `wildlifeAlerts` surfaces a medium `wildlife:F-001` alert in
  `get_observation().alerts` with `basis: advisory-projection`,
  `settlementInput: false` (probe-03).

## What is broken or missing

- **Default payback enforcement is computed from the raw hidden draw when the
  sighting is stale** (`engine/wildlife.ts:783-790`). That makes
  `install_wildlife_control` a threshold oracle over hidden pressure. See
  [findings-and-fixes.md](findings-and-fixes.md) F-02.
- **`advisoryOnly: true` on a never-scouted field creates the wildlife seam**
  (`engine/wildlife.ts:820-826`), activating hidden-pressure damage without any
  sighting — the docs say scouting is the opt-in. Verified in
  `probes/probe-08-seam-activation.seed1.out`: `install_wildlife_control` with
  `advisoryOnly: true` at day 120 returned `OK` with
  `observationsCount: 0` while `seamActive` became true and
  `fieldDamageFactor` dropped from 1 to 0.975.
- `get_wildlife_status` omits `activationNotice` until the seam already exists
  (`tools/registry/wildlife.ts:221-226`), so an unscouted agent never sees the
  warning that scouting activates damage (`probe-08`: `hasActivationNotice:
  false` before the seam).

## Fixes

- Require a fresh sighting for the enforcement fallback (return a
  `SCOUT_REQUIRED`-style code instead of `wildlifePressure(...)`).
- Make `installWildlifeControl` leave an absent seam absent (or create it only
  when `observations` exists), so an advisory install cannot opt a field into
  the damage model.
- Move the `activationNotice` into the pre-seam branch of `get_wildlife_status`.
