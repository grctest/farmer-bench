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
