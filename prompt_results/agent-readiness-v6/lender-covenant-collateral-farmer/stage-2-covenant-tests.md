# Stage 2: Covenant tests — lender-covenant collateral farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Read-only previews versus the Night check; day/package prerequisites, state-derived ratios, breach ordering, waiver fees, rate step-ups, cure/default timing and repeated-night idempotency.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_lender_status` covenant preview (read), Night check via `finance/lending-night.ts#covenantsNight` | source-verified |
| Provider schema / fallback | `whatIf` and covenant input keys registered | source-verified |
| Dispatcher validation | Previews cannot mutate; Night gated by phase | source-verified |
| Handler | `engine/lender.ts#covenantResults`, `#covenantRemedy`; `finance/lending-night.ts#checkLenderCovenants` caller | source-verified |
| Engine mutation | Breach applies waiver fee, rate step-up and default markers once per period | source-verified |
| Scheduler / Night caller | `finance-system.ts` calls `covenantsNight` once per night | source-verified |
| Persisted state / invariants | Period markers prevent duplicate-night charges | source-verified |
| Observation / alert | Breach codes and curing enabling tools surfaced in lender status/observation | source-verified |
| Ledger / NAV / scoring | Waiver/default fees post to ledger and affect debt/NAV | source-verified |

## Positive path

A compliant package passes the Night check with no fee; a preview shows the same state-derived ratios without mutation.

## Negative / guard path

A breach is applied in defined order with a fee and rate step-up, and re-running the same night is a no-op.

## Exact source citations

- `src/farmbench/engine/lender.ts#covenantResults`, `#covenantRemedy`, `#checkLenderCovenants`
- `src/farmbench/engine/finance/lending-night.ts#covenantsNight`
- `src/farmbench/engine/finance-system.ts`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
