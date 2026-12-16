# Verification record: ARC/PLC (`arc_plc`)

## What was checked and how

- Method: source-first static audit of the current tree. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. The frame is recorded for comparability; no run was executed.
- Claim labels: every statement in the stage documents is **source-verified** or **historical** (prior-audit text only). No claim is **committed-artifact** or **runtime-probed**.

## Source files inspected

- `src/farmbench/engine/programs.ts` (constants `:123-127`, `:293-301`; `fsaElectionDayFor` `:146`; `fsaEligibility` `:324`; `plcPaymentCents` `:368`; `arcPaymentCents` `:397`; `crpEnrollmentEffects` `:729`; `allocateExtendedPrograms` `:647`; `fsaEligibilityForState` `:1025`; `postFsaArcPlc` `:1489`; `acreageSpotCheck` `:1722`)
- `src/farmbench/engine/finance/lending-night.ts` (`settlementSweepsNight` `:106`, `postFsaArcPlc` call `:129`)
- `src/farmbench/engine/calibrated-finance.ts` (`FSA_CALIBRATED_RULES` `:286`, `FSA_DEADLINE_BASIS_DAY` `:320`, `fsaNetPaymentCents` `:311`)
- `src/farmbench/tools/registry/programs.ts` (`apply_grant` `:504`, `close_program_documents` `:1819`)
- `src/farmbench/tools/registry/finance.ts` (`file_acreage_report` `:1923`)
- `src/farmbench/tools/registry/finance-filings.ts` (`record_arc_benchmark` `:207`)
- `src/farmbench/tools/registry/observe.ts` (`get_programs` `:1304`)
- `src/farmbench/tools/registry/leases.ts` (`enroll_crp` `:2125`)

## Limits of this audit

- The dispatcher path (`TOOL_REGISTRY` → schema → `invokeTool`) was traced by symbol, not exercised.
- No fixed-seed 365-day run proves repeatability; Stage 8 stays Not verifiable.
- Economic viability is not established.
