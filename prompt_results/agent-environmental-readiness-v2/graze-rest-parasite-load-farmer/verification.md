# Verification — graze-rest parasite-load farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized; brief forbids
running tests or the lat CLI).

## What was verified (source-verified)

- Load is raised by real graze days: `grazing.ts:299-302`, persisted by
  `housing.ts:650-651` / `:850-852`.
- Load is decayed by rest: `grazing.ts:361-364`, reached through
  `rotate_pasture`→`restHousingPaddock` (`housing.ts:123-157`).
- Load reaches the herd tick: `livestock-tick.ts:840` reads
  `parasiteLoadForHerd` (`livestock-husbandry.ts:1000-1033`); intake/yield/gain
  `:880`, `:897`; health `:907-909`; mortality `:939-945`; notice `:926-938`.
- Drench path exists and enforces withdrawal: `registry-livestock-parasites.ts:103-182`,
  `herd-work.ts:443-557`, `drenchEfficacy` `livestock-husbandry.ts:949-990`; sale gate via
  `livestock-health.ts#checkLivestockSaleAllowed`.
- Readout exists: `observe-views.ts:661-687`, wired at `:749`.
- NAV entry point: `scoring.ts:777#computeNav`.

## What was NOT verified

- No 365-day run, no seed-42 replay, no tool dispatch. Profit magnitude and the exact
  season outcome are unprobed.
- No runtime confirmation that a full graze→rest→drench cycle settles as source suggests.

## Key queries used

- `grep "parasiteLoad|parasite" src/farmbench --include *.ts`
- `grep "drenchEfficacy|FEC_VALID_DAYS|drench" src/farmbench --include *.ts`
- `grep "advancePaddocksNight" src/farmbench`
- `grep "PARASITE_CONSEQUENCE_MORTALITY_SHARE|REALIZED_LOSS_DAILY_VALUE_SHARE" src/farmbench`
- `grep "paddockCleanReadout|PARASITE_CLEAN_FLOOR" src/farmbench`

## Evidence summary

All claims are source-verified with file:line. Source arithmetic bounds the load dynamics
(+0.05/graze day, ×0.95/rest day) and the consequence sign; it cannot prove a dispatcher
path succeeds. No committed-artifact, runtime-probed or historical evidence was used.

## Enhancement pass (enh-006)

Re-derived every original finding against current source; nothing was taken from the original
report on trust.

- Re-verified: `grazing.ts:243-308` (graze gain), `:322-368` (rest decay), `:379-440` (Night
  clock), `livestock.ts:428-437` (Night caller and occupancy set), `livestock-husbandry.ts:1000-1033`
  (load reader), `livestock-tick.ts:840,862-945` (priced consequence), `observe-views.ts:661-687,749`
  (readout), `registry-livestock-parasites.ts:103-182` and `herd-work.ts:443-557` (both drench
  routes), `housing.ts:123-157,629-700,756-868` (rotate/graze/grazing rest).
- Newly checked: `intercropping.ts:220-429` (cover-graze paddock load and the `restPaddockGrowth`
  caller), `livestock-husbandry.ts:1049-1065` (`TREATMENT_PRODUCT_RULES`), `herd-work.ts:465-473`
  (species/label checks).
- Not re-verified: no seed-42 365-day run, no tool dispatch, no measure of the realised profit
  delta - runtime not re-probed (the fixed setup would be seed 42, current ruleset, "standard
  diversified farm", 365 days).
- Queries used (grep scoped to `src/farmbench`, include `*.ts`): `PARASITE_GAIN_PER_GRAZE_DAY|
  PARASITE_DECAY_PER_REST_DAY|PARASITE_CLEAN_FLOOR|PARASITE_CONSEQUENCE_MORTALITY_SHARE|
  REALIZED_LOSS_DAILY_VALUE_SHARE|PADDOCK_REST_DAYS_REQUIRED`; `advancePaddocksNight|
  restPaddockGrowth|parasiteLoadForHerd|paddockCleanReadout|runDrenchDecision|drenchEfficacy`;
  `paddockId`; `TREATMENT_PRODUCT_RULES`; `handleParasiteActions`; `parasiteLoad` in
  `intercropping.ts`. Docs read: `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`,
  `lat.md/weather.md`, and `prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md`.
- Evidence-class summary of the enhancement: all re-derivations are source-verified (file:line);
  no committed-artifact, runtime-probed or historical evidence was added. The 0.95^n arithmetic
  (`n≈90` to the floor, 0.95^21 ≈ 0.34) was re-checked and is unchanged.
