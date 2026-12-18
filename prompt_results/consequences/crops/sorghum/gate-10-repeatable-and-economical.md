# Gate 10 — Repeatable and economical

> Required proof: a second season terminates without harness faults; guard paths fail safely; support
> cost is separate from viability.

**Verdict: Not verifiable (runtime not re-probed); source reasoning is Partial/Pass-with-caveats.**
Run identity: seed 1 (repeat 2/3), 730 days for the second season, `realism_v1`, `full`/`individual` resolved, `baseline`/`standard`/`pragmatist`.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Whole tool surface; multi-season runs through `farmbench run --years 1..100` (`src/farmbench/cli/commands/run.ts#runRunCommand`) or repeated seasons. |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`. |
| Handler | Dispatcher and engine systems. |
| Engine mutation | Clock rollover (`src/farmbench/engine/clock.ts`), persisted systems. |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `#CANONICAL_SYSTEM_ORDER`; `#assertSameSystemSet`. |
| Persisted state | Everything in Gate 5; `clock` is the only coordinate that changes at the boundary. |
| Observation/alert | Carryover readouts, payable wall, field status. |
| Recovery action | Harvest/terminate/replant, dry, sell. |
| Buyer/disposal gate | Gate 8. |
| Ledger/NAV settlement | Gate 9. |
| Exact source symbols | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. |
| Evidence class | source-verified for structure; no runtime-probed evidence. |

## Source reasoning

- **Second season terminates.** The clock rolls day 365 into `yearIndex + 1`; nothing in the sorghum
  path throws on a second year. A stand that survived the boundary keeps advancing with valid
  `qualityHistory` year indices (invariant allows any non-negative `plantingYear`).
- **Guard paths fail safely.** Planting into an occupied field returns `FIELD_OCCUPIED`; harvesting a
  failed stand returns `CROP_FAILED`; terminating a healthy stand returns `NOT_A_COVER`; wet lots are
  refused with `ELEVATOR_REJECTED` and a `manage_storage` enabling tool; malformed arguments are
  `VALIDATION_ERROR` rather than `HARNESS_ERROR` (`src/farmbench/tools/tool-codes.ts#classifyToolError`).
- **Support cost is separate from viability.** The score is NAV (`#scoreFarmRun`), not tool support;
  ancillary income and custom work have their own caps (`src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`).
- **Economical caveat.** Sorghum's absolute ceiling ($495/ac) is about half corn's ($1,012/ac), so a
  second season is viable only if the drought hedge or lower input cost is actually realised; at
  moderate ET deficits corn out-earns it (see `verification.md` §3).

## Why not verifiable

A second season's termination and absence of harness faults can only be shown by executing a
730-day run. No run, replay, test or probe was authorized in this audit, so this gate is
**not verifiable** rather than passed. The source shows no sorghum-specific fault path, but that is
not the same as an executed clean 730-day outcome.
