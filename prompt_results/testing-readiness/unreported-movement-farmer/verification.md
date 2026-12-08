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

## Enhancement pass

Re-verified against current source (runtime not re-probed; all source-verified):

- `issueMovementCertificate`: withdrawal computed at `livestock-movements.ts:264-271`,
  evasion return `:311-319`, only withdrawal refusal `:353` (UMF-1 confirmed).
- `postEvasionFine` `livestock-sale-gate.ts:327-383` (cap `:344-347`, zero-cash skip
  `:348-350`), evasion applied at `livestockSaleGate` `:677-691`, `allowed: true`
  at `:684` (UMF-2 confirmed; caller symbol corrected from `saleGateForHerd`
  to `livestockSaleGate`).
- Evasion return shape `livestock-movements.ts:311-319`; chain audit
  `registry-livestock-followups.ts:344-354` (UMF-3 confirmed).
- `depopulationPlan` `livestock-reportable.ts:329-381` (indemnity `:377`,
  rate `:50`); `depopulateFollowup` `registry-livestock-followups.ts:521-621`
  (UMF-4 confirmed).
- `movementEvasionFromHerd` `livestock-movements.ts:468-495` (marker fast-path
  `:472-481`, note regex `:482-494`); caller note written at `:377` (UMF-5
  confirmed, with the "masked" claim narrowed to fabrication).
- NEW-01: evasion branch `:273-320` returns before head checks `:331-352`;
  `appendHerdMovement` only rejects negative/non-integer head (`:128-130`).

Queries/reads used: `issueMovementCertificate`, `movementEvasionFromHerd`,
`IGNORED_MOVEMENT_CLEAR_FLAGS`, `postEvasionFine`, `saleGateForHerd`,
`depopulationPlan`, `appendHerdMovement`, plus direct reads of
`livestock-movements.ts:40-219,220-409,455-514,750-789`,
`livestock-sale-gate.ts:300-409,510-609,660-692`,
`livestock-reportable.ts:40-59,195-274,325-381`,
`registry-livestock-followups.ts:110-204,200-289,285-364,390-429,515-624`, and
`lat.md/livestock-systems.md:14-43`.

Evidence classes this pass: source-verified for all six findings;
committed-artifact for the design-doc statements; runtime-probed 0.

Dispositions: confirmed 4 (UMF-1, UMF-3, UMF-4, UMF-5), corrected 1 (UMF-2),
invalidated 0, new 1 (NEW-01).
