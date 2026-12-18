# Stage 6 — Observation and alerts

Verdict: **fully functional**. Evidence class: **source-verified**. No runtime
probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed (E) | pass | `get_field_status`, `get_observation`, `scout_field` all single-registered and provider-visible. |
| Reachable (R) | pass | `get_field_status`/`scout_field` phase `'*'`; `get_observation` order 0. |
| Executed (X) | pass | `buildObservation` composes `allAlerts`, which includes `weedManagementAlerts`. |
| Effective (F) | pass | Values are state-derived; thresholds and enabling tools are disclosed. |
| Observable/recoverable (O) | pass | Specific codes with `enablingTool`; advisory projection labelled. |
| Settled/durable (S) | pass | Observation-only; no settlement mutation. |
| Repeatable/economical (P) | n/a | stage 8. |

## Evidence matrix

| Claim | Exact symbol / path | Evidence class |
|---|---|---|
| `weedRisk` discloses seedbank/stage/carryover/resistance/projection | `tools/registry/observability.ts#weedRiskView` L444–492 | source-verified |
| Thresholds 0.5 seedbank, 0.5 resistance, 0.4 carryover | `observability.ts#weedRiskView` L452/L465/L472 | source-verified |
| Advisory projection labelled | `observability.ts` L484–491; `observe-alerts.ts` L2545–2551 | source-verified |
| Weed alerts in observation tail | `engine/observe-alerts.ts#weedManagementAlerts` L2510–2589; `engine/observe-views.ts#allAlerts` L5076; `engine/observe.ts#buildObservation` L4680 | source-verified |
| Scouting reveals weed seedbank + cost ladder | `engine/scouting.ts#scoutingTruth` L87–91; `tools/registry/field-work.ts#scout_field` L988–1009 | source-verified |
| Result codes registered | `tools/tool-codes.ts` (`WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_BUILDING`, `WEED_RESISTANCE_LIMIT`, `HERBICIDE_CARRYOVER_HIGH`, `SCOUT_REQUIRED`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_field_status` (phase `'*'`, accepts
  `field_ids[]`, `include_zones`, paging); `get_observation` (order 0);
  `scout_field` (action `scout`, phase `'*'`, optional `zoneId`);
  `get_scouting_history` (read). Read-tool schemas narrow arguments to entity
  ids, paging, `detail` and `action` (`registry.ts#readToolArgKeys`).
- **Registration/availability predicate:** single registrations; no
  placeholder; phase `'*'` means available in all four interactive phases.
- **Handler:** `getFieldStatus` calls `weedRiskView` (L636); `scout_field`
  invokes `scoutingObservation` and publishes `weedLadder` from
  `weedLadderCostOrdering`; `buildObservation` → `allAlerts` →
  `weedManagementAlerts`.
- **Engine mutation:** only `scout_field` charges scouting cost/owner hours and
  appends a bounded scouting record; it explicitly books **no weed tool cost**
  (`field-work.ts` L1008–1009). `get_field_status`/`get_observation` are pure
  reads.
- **Scheduler/Night caller:** none for the read; alerts are regenerated from
  persisted state each observation.
- **Persisted state/invariants:** scouting history bounded by
  `SCOUTING_HISTORY_LIMIT` (12 visits); alert ids deduped by `finalizeAlert`.
- **Observation/alert details:** persisted alerts
  `weed:<field>:seedbank` (medium/large stage, `settlementInput: true`,
  `enablingTool: 'scout_field'`), `weed:<field>:resistance` (≥0.5),
  `weed:<field>:carryover` (≥0.4, `enablingTool: 'get_crop_guide'`), plus the
  advisory `weed_projection:<field>:seedbank` (`settlementInput: false`).
  `weedRisk.alerts[]` exposes `WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_BUILDING`,
  `WEED_RESISTANCE_LIMIT`, `HERBICIDE_CARRYOVER_HIGH`, each with an enabling
  tool. Scouting discloses `weedLadder` (weeder 800c/0.4h, hoe 1400c/0.6h,
  herbicide 2800c/0.1h) cost-ordered, so the agent can act before the season is
  lost.
- **Ledger/NAV settlement:** none from observation; the spray booking gate
  requires a fresh scouting read on crops with a pest profile, returning
  `ENABLING_TOOL_REQUIRED` tagged `SCOUT_REQUIRED` (scope: chemical path only).
- **Exact source symbol:** `tools/registry/observability.ts#weedRiskView`,
  `engine/observe-alerts.ts#weedManagementAlerts`,
  `engine/observe-views.ts#allAlerts`, `engine/scouting.ts#scoutingTruth`,
  `tools/registry/field-work.ts#scout_field`.
