# Spray damage and pests

**Audit lens:** 02 partial coverage application farmer  
**Stage verdict:** Partial: scalar live, grid local damage unwired  
**Evidence:** source-verified

## What the design promises

Prompt 3.5 asks that over-spray damage stay local and pest pressure move to neighbouring zones.

## What I checked against current source

- `sprayDamageForDeposit` is live at `crop-operations.ts:816` (source-verified).
- `spreadPestZoneToZone` is live at `crop-zone-commit.ts:848,857` (source-verified).
- `sprayDepositCell` (grid kernel) has no caller (source-verified).

## Verdict

Partial: scalar live, grid local damage unwired.

## Related findings

F6, F5
