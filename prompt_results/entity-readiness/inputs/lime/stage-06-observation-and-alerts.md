# Stage 6 — Observation and alerts (`lime`)

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

## Gate table

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `recommend_lime` (observe, `phase '*'`, read-only), `get_field_status`, `get_soil_report`, `get_inventory`, `get_observation`, and the web lime card are all registered. |
| Reachable | pass | Observation tools have no domain prerequisite and are available in every phase. |
| Executed | pass | `recommend_lime` derives rates from completed soil-test composites or field pH; `buildObservation` publishes lime status/staleness/advice. |
| Effective | pass | Rate, status, band, target pH, expected step and `enablingTool: apply_lime` are disclosed; pending inputs show undelivered lime with ETA. |
| Observable/recoverable | pass | In-band/stale/at-ceiling states are named; `enablingTool` hints resolve to registered tools; purchase and booking remain gated with specific codes. |
| Settled/durable | pass | Observations are projections of persisted state; no advisory number enters settlement (`settlementInput:false`, basis `advisory-projection`). |
| Repeatable/economical | pass (technical) | Read-only; repeated reads do not mutate state. Economics not probed. |

## Evidence matrix

| Material claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Lime rate is disclosed from engine truth | `tools/registry/w3-read-tools.ts#recommendLimeTool:264-347` → `soil-variable-rate.ts#limeRecommendationsByZone` | source-verified | confirmed |
| Rate is not caller-trusted on the apply path | VRA lime rate derived from zone pH (`registry-work-order-lime.ts#createLimeVraWorkOrders:402-405`); `apply_lime` caller rate is the agent's own chosen rate bounded `(0,10]` | source-verified | confirmed |
| Field status publishes lime state | `tools/registry/observability.ts:654,2635` `limeStatus: field.lime?.status ?? 'none'` | source-verified | confirmed |
| Observation publishes staleness + advisor rate | `tools/registry/observe.ts:1093-1124`; `engine/observe-alerts.ts#fieldDecisionProjection:3512-3539` (`limeAdvice`) | source-verified | confirmed |
| Advised numbers are labelled advisory | `observe-alerts.ts:3535-3537` `basis:'advisory-projection'`, `settlementInput:false`; `enablingTool:'apply_lime'` | source-verified | confirmed |
| Next enabling tool is disclosed | `recommend_lime` result `enablingTool:'apply_lime'` (`:342`); `limeAdvice.enablingTool` (`:3537`) | source-verified | confirmed |
| Pending inventory is disclosed | `tools.md:31` `pendingInputs` lists paid-but-undelivered input orders with due day; `get_inventory` lists delivered lots | source-verified (doc) | consistent |
| Web card prefills purchase/spread/kit | `lat.md/web-client.md# Lime card:978-980`, `src/_astro/src/components/game/lime-card.tsx#limeFieldRows` | source-verified (doc) | consistent |
| Enable-tool hints resolve | `observe-alerts.ts#noticeEnablingTool` + `registry.ts#enablingToolCoverageReport`, `engine/enabling-tool-aliases.ts` | source-verified | confirmed |

## Complete trace

- **Public tool/action & schema:** `recommend_lime` accepts `fieldId/field_id`,
  `targetPh` (finite positive), optional `bufferPh`; returns per-zone `tonsPerAcre`,
  `totalTons`, `basis`, `enablingTool`. `get_field_status`/`get_observation` are
  identity/filter/paging reads (`lat.md/tool-catalog.md:15`).
- **Registration / availability:** `w3-read-tools.ts#w3ReadToolEntries` spreads
  `recommendLimeTool` into observability; phase `'*'`, `readOnly: true`.
- **Handler:** pure read; no state mutation.
- **Engine mutation:** none.
- **Scheduler/Night caller:** observation system runs each tick (`tick.ts#CANONICAL_SYSTEM_ORDER`).
- **Persisted state & invariants:** reads `field.soil`, `field.soilTests`, `field.lime`,
  `state.inventory`, `state.scheduled`; no writes.
- **Observation/alert:** `buildObservation` projects the fields above; `limeAdvice`
  status `acidic|in-band|at-ceiling` with `optimalBand {min:6,max:7}`.
- **Ledger/NAV settlement:** none (advisory only). `settlementInput:false` keeps
  advisory numbers out of `buildObservation.settlementBasis.persistedIds`.
- **Evidence class:** source-verified; committed-artifact for generated observe schemas;
  no runtime probe.

## Notes / open items

- `recommend_lime` lets the caller set `targetPh`; the field-observation `limeAdvice`
  uses the engine constant `LIME_NEUTRAL_PH = 6.8` and the same recommendation curve,
  so the two can disagree only when the caller deliberately chooses another target.
  The advice states its basis, so this is disclosed, not hidden.
- The advisory recommends a positive rate for `in-band` pH 6.0–6.8 while the booking
  warns "extra lime is unlikely to pay"; this is test-pinned
  (`tests/unit/engine/lime-advice-observation.test.ts:70-75`) and therefore intended.
