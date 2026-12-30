# 3. Expiry check

Prompt question: **does `infoNotExpired` gate whether a record is still usable, and is it consulted live?**

## Source trace and live caller chain

`src/farmbench/engine/info-state.ts#infoNotExpired` is inclusive on the expiry day: `current.yearIndex * 365 + current.day <= expiresYearIndex * 365 + expiresDay`.

Live callers that gate use of a dated record:

| Consumer | Chain | Effect |
|---|---|---|
| Imagery prescription | `imagery.ts#imageryFresh` → `applyImageryPrescription` (`imagery.ts:264`) | stale order returns `PRECONDITION_FAILED` with `enablingTool: 'order_imagery'` |
| Imagery field view | `observe-views.ts#imageryObservation` | publishes `fresh` / `daysToExpiry` and switches `enablingTool` |
| Advice read lookup | `info-advice.ts#staleRead` (`info-advice.ts:246`) → `get_advice` with `adviceReadId`/`read_id` | returns `STALE_ADVICE` with `enablingTool: 'get_advice'` |
| Advice retained list | `info-state.ts#activeAdviceReads` | only non-expired reads in the active list |
| Delivered advice signal | `market-advice.ts#adviceSignalFresh` → `adviceSaleDecision` → `registry-work-orders.ts` (storm/frost work-order gate) | stale signal is not consumed as a decision input |
| Equipment recommendation | `tools/registry/machinery.ts:1060` (`buy_machine` with `recommendationId`) | returns `STALE_ADVICE` with `enablingTool: 'get_advice'` |
| Observation stale advice | `observe-alerts.ts:3454` | raises `advice:stale:<id>` |
| Subscriptions / sensors | `info-subscriptions.ts:132`, `info-sensors.ts:179` | expiry of active records |

## Runtime probe (seed 1)

- At day 15 (expiry day) `get_imagery_status` reported `fresh: true, daysToExpiry: 0`, and `apply_imagery_prescription` succeeded (`OK`, 45,000 cents).
- At day 16 `get_imagery_status` reported `fresh: false, daysToExpiry: -1`; `apply_imagery_prescription` returned `PRECONDITION_FAILED`.
- `get_advice` with the expired `adviceReadId` returned `STALE_ADVICE` with `enablingTool: "get_advice"`.

## Findings from this stage

1. The engine's stale `applyImageryPrescription` result includes `data.reason` and `data.enablingTool: 'order_imagery'`, but the registry wrapper (`src/farmbench/tools/registry/imagery.ts:57`) returns only `{ orderId }` for failures. The agent sees `PRECONDITION_FAILED` with no enabling tool and no reason. (See findings-and-fixes F3.)
2. Expiry itself is consulted live and before use — the gate is real, not advisory-only.

## Verdict

**Works, with a disclosure gap on the imagery refusal.** `infoNotExpired` gates use on the expiry day inclusively and is consulted live in imagery prescriptions, advice lookups, work-order advice signals, and equipment recommendations. The stale imagery refusal loses its enabling tool at the tool boundary.

## Evidence

- `source-verified`: the caller table above.
- `runtime-probed`: day 15 vs day 16 probes; `get_advice(adviceReadId=stale)` probe.
