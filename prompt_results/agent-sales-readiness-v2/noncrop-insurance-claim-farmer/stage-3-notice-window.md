# Stage 3 - Notice window

Does `claimNoticeMet` enforce 30 days, with a caller attestation unable to waive the
deadline?

- Probe command (intended): `bun run farmbench smoke --seed 1`, record an incident on day
  10, claim on day 35 (inside) and day 50 (outside), passing `lossDay: 40` and
  `reportedDay` overrides.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS` :100,
  `#claimNoticeMet` :103-117.
- `src/farmbench/tools/registry/insurance.ts#nonCropObservedLoss` :134-173,
  `#claim_non_crop_loss` :1446-1685, `#get_non_crop_insurance` :1119-1250.

## Verdict: works

- The notice clock runs from the **recorded** incident/event day
  (`incident.openedYearIndex/openedDay`, or the event start tick converted to a clock),
  using absolute `year*365 + day` ordinals, so a year boundary is handled.
- A caller `lossDay` is echoed in `ignoredArgs`, never used; a caller `reportedDay` is
  validated (must equal the current day) and also echoed. Both claim paths derive
  `noticeMet` from state.
- `claimNoticeMet` refuses a claim reported before the loss and one older than 30 days;
  `alreadySettled` short-circuits to false.
- A late claim returns `CLAIM_DENIED` with `noticeDays: 30` and a named reason.

No defect found in this stage.

Findings: none.
