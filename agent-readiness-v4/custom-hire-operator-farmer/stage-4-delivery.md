# Stage 4 — Delivery (v4)

## Intended behavior

`prompts/26-custom-hire-operator-farmer.md` §3.4 asks for scheduled work on fields, fuel/wear ledger postings, `get_action_capacity`, and quality/timeliness effects.

## Current state

**Works (source-verified, runtime not re-probed).** An immediate `till` hire posts fuel, applies `applyMachineWear` and `machineFuelBurnL`, and advances engine hours/condition (`src/farmbench/tools/registry/machinery.ts#hire_contractor`:1243-1281 region; F8). Mature harvest and till hires call the real field-completion helpers (F11). Immediate `spraying`/`plant`/`drill` return `ENABLING_TOOL_REQUIRED` instead of a silent charge (F11). Contractor bookings carry their own insurance and adjust reputation on honour/cancel (`machinery.ts:1392,1477`).

**Broken/missing.** F4's `daysLate` is still caller-supplied rather than derived from a work-order deadline (v3 residual). F8 residual: the machine is the first serviceable one, not service-matched. No new blocker.

## Fix

Derive `daysLate` from a real booking deadline and accept an explicit `machineId` for attribution.

## Verdict

Delivery posts real field effects and machine costs; timeliness attribution is still caller-declared.
