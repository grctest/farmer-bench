# Verification record: EQIP cost-share

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/tools/registry/programs.ts` (`apply_grant` `:504-1153`; EQIP helpers `:143-457`; `apply_eqip_preapproval` `:1406-1507`)
- `src/farmbench/engine/programs.ts` (`normalizeProgramId` `:53-63`; `programStackingConflict` `:78-105`; `evaluateExtendedProgram` `:531-626`; `extendedProgramPaymentCents` `:629-644`; `allocateExtendedPrograms` `:647-679`)
- `src/farmbench/engine/calibrated-finance.ts` (`CALIBRATED_PROGRAMS.eqip` `:343-352`; `eqipReimbursementLagDays` `:336-341`; `eqipCoverCropRateCentsPerAcre` `:368-373`)

## Limits

- No 365-day run proves repeatability or economics.
- Preapproval chronology was established by reading the key format and checks, not by running the tools.
