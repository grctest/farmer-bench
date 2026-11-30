# Stage 4 — Marketing plans (price-forecast marketer farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`record_marketing_plan`, alias `set_marketing_plan`, `get_marketing_plan`: revisions, crop/acre/share validation, duplicate aliases, actual evaluation basis; whether coherence measures realized price or outcome variance.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `record_marketing_plan` at `info-economy.ts:948`, `set_marketing_plan` at `info-value.ts:66` (alias parity fixed). | source-verified |
| Reachable | Crop/acre/share validated at creation (`marketing-plan.ts:169`). | source-verified |
| Executed | Both names resolve to `createMarketingPlanRecord:169`/`evaluateMarketingPlan:228`. | source-verified |
| Effective | Coherence is a descriptive grade with read-tool consumers only (PFM-02). | source-verified |
| Observable/recoverable | `get_marketing_plan` discloses plan and evaluation; enabling tools on rejection. | source-verified |
| Settled/durable | Plan revisions persist with identity; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Revisions replace prior plan state; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `record_marketing_plan(crop, acres, share, ...)`, `set_marketing_plan(...)` alias, `get_marketing_plan`.
- **Registration/availability:** `info-economy.ts:948`, `info-value.ts:66`; `TOOL_REGISTRY:579`.
- **Handler:** marketing-plan handlers.
- **Engine mutation:** `marketing-plan.ts#createMarketingPlanRecord:169`, `#evaluateMarketingPlan:228`.
- **Scheduler/Night caller:** evaluation reads persisted plan/price state; no sale consumer.
- **Persisted state/invariants:** plan records; `assertStateInvariants:115`.
- **Observation/alert:** `get_marketing_plan`; `buildObservation:2702`.
- **Ledger/NAV:** none; plan grade does not reach settlement.
- **Exact symbols:** `src/farmbench/engine/marketing-plan.ts:169,228`; `src/farmbench/tools/registry/info-economy.ts:948,1000,1022`; `src/farmbench/tools/registry/info-value.ts:37,66`; `src/farmbench/engine/scoring.ts:968`.

## Positive path
Record a coherent plan; assert stored evaluation and no duplicate alias entry.

## Negative / guard path
Record an invalid share; assert validation rejection. Guard gap PFM-02: plan coherence does not change realized price or NAV.

## Findings raised in this stage
PFM-02 (shared with stages 3 and 7). Alias parity is fixed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — PFM-02 remains open in current source. Current relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`. Historical stage analysis above is retained; no runtime probe was run.
