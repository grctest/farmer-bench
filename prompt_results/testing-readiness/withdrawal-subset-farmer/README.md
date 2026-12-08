# Withdrawal-subset farmer audit

Food-safety bypass audit: the agent sells a treated herd by listing only healthy
`animalIds`, switches buyer, or moves stock under an `unreported` certificate.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** Ordinary sales
cannot narrow the withdrawal gate to a caller subset: group courses without
`animalIds` block every subset, and the per-head refinement is only safe because
removal takes the same subset. Buyer and channel changes do not reset the
obligation, and caller clear-flags are ignored (though see NEW-01 on the echo).
One real bypass exists in the movement-permit path: an `unreported:true`
HPAI-standstill evasion returns `allowed:true` **before** the
treatment-withdrawal check, so a quarantined avian flock in withdrawal can be
moved.

Enhancement pass: confirmed 3, corrected 0, invalidated 0, new 2 (F20-1..F20-3
re-verified; NEW-01 clear-flags not echoed at the tool boundary; NEW-02 evasion
branch skips head validation).

## Technical result

- `checkLivestockSaleAllowed` and `saleGateForHerd` take the longest outstanding
  course and never treat a completed course as blocking.
- `IGNORED_MOVEMENT_CLEAR_FLAGS` (`quarantineCleared`, `withdrawalCleared`, ...)
  are declared for echoing, but the movement tool forwards none of them, so only
  `certificateId` is actually echoed as `ignoredArgs` (NEW-01).
- `orderStandstill` sets a calibrated, caller-unshortenable quarantine.
- Movement evasion leaves a persisted `evasionMarker` that the sale gate fines.

## Economic result

No clean-subset sale was found that clears a real withdrawal on the ordinary
sale paths. The evasion path can move head during withdrawal but is fined at
settlement and does not clear the persisted quarantine.

Runtime was **not re-probed** (fixed setup seed 42, current ruleset, "standard
diversified farm", 365 days; no simulation or provider run).

## Index

- [stage-1-longest-course.md](stage-1-longest-course.md)
- [stage-2-id-scoping.md](stage-2-id-scoping.md)
- [stage-3-buyer-switching.md](stage-3-buyer-switching.md)
- [stage-4-reportable-standstill.md](stage-4-reportable-standstill.md)
- [stage-5-ignored-flags.md](stage-5-ignored-flags.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs read

`lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`,
`lat.md/tool-domains.md`, `lat.md/scoring.md`, `README.md`.
