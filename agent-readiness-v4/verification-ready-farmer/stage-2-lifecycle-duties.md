# Stage 2 — Lifecycle duties (verification-ready, v4)

Duties and their operator-minute costs are computed in the engine but still have no public reader.

**Works.** `allDuties` (`src/farmbench/engine/lifecycle-chains.ts:368`), `chainTimeCostMinutes` (`:411`), `walkChain` (`:376`) and `lifecycleChainNotices` (`:62`) still produce the 25-duty registry and the day-1/45/60 chain-window notices. `lifecycleChainNotices` is called from `src/farmbench/engine/events.ts:172`.

**Still broken (VRF-6).** No `get_lifecycle_duties` tool exists — the seed-1 probe found it absent from the tool registry — and `buildObservation` carries no `chainSeasonStage`. The `careDutyCoverage` consumer (`src/farmbench/engine/care.ts:349-367`) is engine-internal. Chain windows and static filing deadlines remain invisible to the agent (VRF-7).
