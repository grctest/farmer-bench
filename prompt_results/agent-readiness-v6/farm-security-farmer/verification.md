# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/farm-security.ts`: `SECURITY_CONTROLS` (22-60), `MAX_SECURITY_CONTROLS`/`MAX_SECURITY_ALARMS` (57/60), `PATROL_COST_CENTS` (66), `theftExposureFactor` (101), `installSecurityControl` (207), `runSecurityPatrol` (278), `raiseSecurityAlarm` (323), `investigateSecurityAlarm` (390-440) read in full, `theftDeterrenceFactor` (481-522) read in full, `securityAlerts` (580).
- `src/farmbench/engine/finance/transfers-night.ts#theftNight` (182-240) read; `theftDeterrenceFactor` call at 211 without site.
- `src/farmbench/engine/finance-system.ts` Night composition.
- Tool group `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`.

## Evidence classes
- source-verified: all claims (the payback figures are arithmetic over source constants).
- historical: prior F1/F3/F4 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Theft event frequency was not enumerated, so FS-2 is stated as break-even event counts, not a final probability. Economic viability not concluded. Frontend docs out of scope.
