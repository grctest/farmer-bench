# Step 3 — Name booleans as predicates

Two boolean parameters still read as flags rather than predicates. [source-verified]

## N-01 — `envelope(ok)` — `runner/dispatcher.ts:619-623`

`function envelope<TData>(session, ok: boolean, code, data)` with a tail choosing `{ ok: true, … }` vs `{ ok: false, …, data: … }`. Proposed: rename the parameter to `isSuccess` throughout the function body. **Do not rename the emitted `ok` field** — it is part of the `ToolEnvelope` wire contract consumed by agents, tests and `lat.md/error-model.md`. [source-verified]

## N-02 — `coopOpportunityRelevance(active)` — `engine/coop-system.ts:561-563`

JSDoc says "before a co-op/contract/diversified domain is active", so the parameter means `isDomainActive`. Proposed: rename to `isDomainActive` and update all call sites (the symbol is exported, so search the whole tree). **Do not rename the `active` field** returned by `diversifiedObservationBlock` (`:578`) — that is an agent-visible observation shape. [source-verified]

Both renames are parameter-only; no runtime value or emitted key changes. The existing predicate names `isSuccessfulEnvelope` / `isFailedEnvelope` already satisfy this step and are left alone. [source-verified]
