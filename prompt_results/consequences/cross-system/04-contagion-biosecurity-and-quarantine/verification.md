# Verification - contagion, biosecurity and quarantine

## Source-derived checks performed
- Read `src/farmbench/engine/livestock-sale-gate.ts` (codes, evasion fine, gate order) lines 1-120, 280-499, 500-754.
- Read `src/farmbench/engine/livestock-movements.ts` material-vector and replacement migration (640-803).
- Read `src/farmbench/engine/food-safety.ts` hold/residue/apiary/consumption gates (820-1014).
- Read `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (301-359).
- Read `src/farmbench/engine/livestock-health.ts` treatment/withdrawal/sale eligibility (130-259).
- Read `src/farmbench/engine/waste-system.ts` duty/spill/dead-stock/liability (1-150, 150-340, 440-590, 880-960).
- Confirmed processor slot ledger (`src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`, `#withProcessorSlotBooking`) and apiary once-keys via committed `lat.md/livestock.md`.

## Replay / year-boundary assertions
- Withdrawal, quarantine and hold stamps are absolute ticks/ordinals and survive rollover.
- Herd replacement carries withdrawal and disease stamps; it does not carry confirmed episode identity (F-04-02).
- Residue flag clearance is attestation-shaped and leaves no evidence row (F-04-01).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- All verdicts are source-derived; no runtime contagion spread is claimed.
