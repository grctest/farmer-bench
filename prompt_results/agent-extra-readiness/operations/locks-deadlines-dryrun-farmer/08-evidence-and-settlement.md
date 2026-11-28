# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that the protections hold, or is it cosmetic?

## Persona framing
AI agent triggering repeated failures to reach the three-strike lock, reading deadlines from observations, and previewing mutating actions with a dry run.

## Probes executed in this run
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019.ts` — `createRun({seed:'1'})` → three identical unknown-tool calls → `UNKNOWN_TOOL, UNKNOWN_TOOL, LIMIT_REACHED` with `lockedUntilPhase:'next phase'` and `isRealPhase:false`; `get_action_capacity` → `{crewHours:6, availableCrewHours:5.66, overheadReserveHours:1.36, schedulableCrew:1, trucks:1}`; dry-run preview `stateChanged:false`, hash unchanged; `get_grid_status` advertised.
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019b.ts` — `borrow_operating_line({amountCents:5000,dry_run:true})` → `stateChanged:true`, live hash unchanged.

## Settlement summary
Protections are live and probe-confirmed: result codes, three-strike lock, dry-run isolation, and reserve-adjusted capacity fields. Remaining issues are observability/precision gaps (active locks, concrete unlock phase, per-tool admission), not missing mechanics.

## What remains unverified
No live model provider was invoked. No full 365-day replay was treated as evidence for this lens. Where a stage lists no probe, it is source-verified only.
