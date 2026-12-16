# Verification record: manure management plan

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/manure-management.py` equivalent: `src/farmbench/engine/manure-management.ts` (constants `:17-25`; `mmpApplicable` `:145`; `mmpConstructionPermitRequired` `:149`; `mmpCadenceStatus` `:152`; `manureManagementStatus` `:204-326`; `manureManagementAnnualFeeCents` `:328`)
- `src/farmbench/engine/finance-system.ts:186`
- `src/farmbench/engine/compliance.ts` (late MMP penalty path)
- `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

## Limits

- No 365-day run proves repeatability or economics.
- The filing and fee paths were traced by symbol, not exercised.
