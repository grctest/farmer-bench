# Verification

How this audit was produced and what is and is not verified.

## Method

- Read the design docs named by the brief: `lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/architecture.md`, and the tool-domain/catalog docs, plus the repository `README.md`. Test, plans and deferred docs were excluded.
- Traced each stage in section 3 of the prompt against the actual source, using `grep`/`glob` scoped to `src/farmbench` and targeted `read` of the cited symbols.
- No code was modified.

## Evidence checked

| Claim | Evidence |
| --- | --- |
| Weather drives pickup misses | `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` forced branch at `precip >= 28` / `tMax >= 35` |
| Outcome is wired into Night | `src/farmbench/engine/livestock.ts` Night `processorPickupOutcome({...wx})` call |
| Reschedule precedes settlement | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (`livestock` before `markets`); `market-system.ts#settleDueProcessing` |
| Sale mutates and settles | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` ledger/inventory/head removal |
| Risk readout exists | `src/farmbench/tools/registry/foundation.ts` (`processorPickupRisk`, `processorPickupDue`) |
| Receivable not written off | `sellLivestockProduct` full `revenueCents` debit vs `settleProcessingItems` reduced credit |

## Not verified (requires execution)

The environment constraint for this run forbids the `bash` tool, so no fixed-seed 365-day run was executed and no counterfactual cash/NAV numbers were measured. The stage-7 profit recommendation is a test plan, not a measured result. Numeric expectations (penalty magnitude, receivables gap) are derived from source constants, not observed runs.

## Confidence

High for wiring and reachability (directly read in source). Medium for profit magnitude (reasoned from constants, not run). Low for anything depending on a specific seed's weather sequence.
