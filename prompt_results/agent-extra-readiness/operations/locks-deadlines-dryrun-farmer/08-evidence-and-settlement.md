# 10 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent triggering repeated failures to reach the three-strike lock, reading deadlines from observations, and previewing actions with a dry run to verify live state is untouched.

## Probes actually executed
- Executed `/workspace/.bun/bin/bun /tmp/opencode/probe19.ts` with `createRun({seed:'1'})`: `get_action_capacity` → `{crewHours:6, availableCrewHours:5.66, overheadReserveHours:1.36, crew:1, schedulableCrew:1, machines:10, trucks:1}`.
- Three identical `audit_no_such_tool` calls → `UNKNOWN_TOOL`, `UNKNOWN_TOOL`, `LIMIT_REACHED` with `lockedUntilPhase:'next phase'`.
- `borrow_operating_line` with `dry_run:true` → `OK`, `stateChanged:true`, `previewChanges:['finance','ledger']`; live state hash unchanged (isolated re-run: 99ff8361… before and after).
- `buildObservation` on the seeded session → 6 deadlines, no lock metadata.

## Settlement summary
Protections are live and probe-confirmed; the remaining issues are observability/precision gaps, not missing mechanics.

## What remains unverified
No live model provider was invoked (no operator authorization). No full 365-day `--driver scripted_farm_year` replay was treated as evidence for this narrow lens; stage conclusions rest on the cited live-caller chains and the probes listed above. Where no probe is listed for a stage, that stage is source-verified only.
