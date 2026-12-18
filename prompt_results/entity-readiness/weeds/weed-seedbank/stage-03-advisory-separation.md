# Stage 3 — Advisory separation

Verdict: **fully functional** (advisory boundary by design; not creditable as
settlement). Evidence class: **source-verified**. No runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed (E) | pass | Projection published only on `weedRisk` and as an advisory alert. |
| Reachable (R) | pass | `get_field_status` phase `'*'`; observation available each field. |
| Executed (X) | pass | Helper is called by status/alert readers; no writer callers exist. |
| Effective (F) | pass (boundary) | Projection writes no seedbank and posts no settlement. |
| Observable/recoverable (O) | pass | Explicit `advisory: true`, `settlementInput: false`, `forecastLabel`. |
| Settled/durable (S) | pass (negative) | Not a settlement input by construction and by authority map. |
| Repeatable/economical (P) | n/a | stage 8. |

## Evidence matrix

| Claim | Exact symbol / path | Evidence class |
|---|---|---|
| Multi-season wrapper over nightly helper | `engine/soil.ts#projectWeedSeedbank` L1287–1335 (calls `advanceWeedSeedbank` L1313/L1325) | source-verified |
| Only callers are status/advisory readers | grep: `tools/registry/observability.ts#weedRiskView` L484 and `engine/observe-alerts.ts#weedManagementAlerts` L2531; no settlement/writer caller | source-verified |
| Advisory flag on status read | `observability.ts#weedRiskView` returns `advisory: true` L491; description L503 "never a settlement" | source-verified |
| Advisory flag on alert | `observe-alerts.ts` L2535–2553: `forecast: true`, `basis: 'advisory-projection'`, `settlementInput: false`, `persistedId` points at the `weed:` alert | source-verified |
| Authority classification | `validity/authority-map.ts` L96–102: `authority: 'advisory-with-caller'`, rationale "writes no seedbank and posts no settlement" | source-verified |
| Persisted alert vs projection ids | `weed:<field>:seedbank` (`settlementInput: true`, L2525–2527) vs `weed_projection:<field>:seedbank` (`settlementInput: false`, L2550) | source-verified |
| No ledger/NAV caller | grep: no `projectWeedSeedbank` in `engine/agronomy.ts`, `engine/scoring.ts`, `engine/tick.ts`, `tools/registry-work-orders.ts` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_field_status` read (schema narrows to
  paging/field-id keys); `get_observation` carries the advisory alert via
  `buildObservation`.
- **Registration/availability predicate:** single registrations for
  `get_field_status` (order 1.5, phase `'*'`) and `get_observation` (order 0).
- **Handler:** `weedRiskView` calls `projectWeedSeedbank({ initial: seedbank,
  seasons: 3, escapesPerSeason: 1, controlsPerSeason: 0 })` L484–489; returns
  `projection` beside `seedbank`, `stage`, `carryover`, `resistance`, `alerts`.
  `weedManagementAlerts` calls it with `seasons: 1` for the next-season forecast.
- **Engine mutation:** none. `projectWeedSeedbank` is pure over a local
  `current` variable; it never writes `field.weedSeedbank`.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** the projection is not persisted; the *persisted*
  seedbank and its `weed:` alert are separate and labelled `settlementInput: true`.
- **Observation/alert:** advisory projection carries a `forecastLabel` and
  `persistedId` so the agent can distinguish forecast from state.
- **Ledger/NAV settlement:** none. This is the gap the prompt asks to expose —
  correctly gapped *by design*: a projection never reaches settlement. Do not
  credit it as a weed loss.
- **Resolved since prior audit:** prior WD-03 ("dead helper") is resolved —
  the projection has two live advisory callers; see
  [findings-and-fixes.md](findings-and-fixes.md).
- **Exact source symbol:** `engine/soil.ts#projectWeedSeedbank`,
  `tools/registry/observability.ts#weedRiskView`,
  `engine/observe-alerts.ts#weedManagementAlerts`,
  `validity/authority-map.ts`.
