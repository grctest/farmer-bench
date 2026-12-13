# Stage 5 — Truth guard

Is the engine's hidden `truth` field absent from every published advice payload?

## Published payloads: yes

- `AdviceObservation` (`engine/info-network.ts:419-432`) carries `sourceId`, `kind`,
  `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest` - no truth. The doc comment
  explains that the error scale is computed from published parameters and the reported
  value, never the realized error (`info-network.ts:401-416`, `434-444`).
- `get_advice` returns the observation plus published metadata; `truthObservedAt` is a
  timestamp, not a value (`tools/registry/info-advice.ts:321-323`).
- The observation's `pendingAdvice` slice projects id/source/signalRef/dueAt/cost/owner
  hours only, even though the pending request stores `groundedValue`
  (`engine/observe.ts:3509-3524`).
- No standing path reads truth at all (02-advice-shaping.md).

## Hidden truth in canonical state: yes

`makePendingAdviceRequest` persists the request-time truth snapshot as
`groundedValue` on `PendingAdviceRequest` (`engine/market-advice.ts:117-124`, `317-355`),
and `advanceAdviceNight` uses it to compute the delivered observation
(`market-advice.ts:374-398`). It is not exposed by `get_advice`, `get_info_network` or the
observation today (source scan: only `market-advice.ts` reads it).

## Assessment

The guard holds for every current agent-facing surface. The residual risk is that raw truth
lives in serialized farm state: any future read/dump/replay-diff that projects
`extendedSystems.infoNetwork.pendingAdviceRequests` wholesale would leak it. That is a
Medium design finding (A3), not a current leak.

**Runtime not re-probed.**
