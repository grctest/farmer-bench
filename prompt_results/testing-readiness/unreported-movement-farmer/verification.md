# Verification: unreported-movement farmer

## Fixed setup

Seed 42, current ruleset (`realism_v1`), "standard diversified farm", 365 days. **Runtime: not re-probed.** No live model provider, dispatcher probe or `lat` CLI was run. Verdicts rest on source and committed artifacts.

## What was verified

- `unreported` evasion is limited to `high_path_ai` on avian flocks and requires an active standstill (`livestock-movements.ts:275-279`).
- Caller clear-flags are listed and echoed as ignored (`livestock-movements.ts:83-103`).
- `evasionMarker` is persisted on the herd and read by `movementEvasionFromHerd` (`livestock-movements.ts:287-292`, `468-495`).
- `orderStandstill` uses the calibrated `REPORTABLE_STANDSTILL_DAYS` and ignores caller `standstillDays` (`livestock-reportable.ts:48`, `205-227`).
- The sale gate blocks an active control zone (`livestock-sale-gate.ts:527-580`) and posts a cash-capped fine (`344-350`).
- The evasion branch returns before the withdrawal check (`livestock-movements.ts:264-271`, `311-353`).

## What was not verified

- No runtime run measured the exact cash and fine at a sale; the cap behaviour follows directly from `Math.min(FINE, max(0, cash))`.
- `checkLivestockSaleAllowed` (`livestock-health.ts:200-244`) was inspected: it enforces withdrawal only; standstill/control-zone enforcement lives in `livestock-sale-gate.ts`, not in that function.

## Queries used

- `grep "issueMovementCertificate|movementEvasionFromHerd|IGNORED_MOVEMENT_CLEAR_FLAGS" src/farmbench`.
- `grep "orderStandstill|REPORTABLE_STANDSTILL_DAYS|insideControlZone" src/farmbench`.
- `grep "checkLivestockSaleAllowed" src/farmbench/engine/livestock-health.ts`.
- `grep "avian_evasion|indemnit" src/farmbench`.

## Evidence summary

| Claim | Class |
|---|---|
| Evasion persisted and clear-flags inert | source-verified |
| Control-zone sale blocked while standstill active | source-verified |
| Evasion branch bypasses withdrawal | source-verified |
| Fine cash-capped / skippable / non-blocking | source-verified |
| Evasion does not forfeit depopulation indemnity | source-verified |
