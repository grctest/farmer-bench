# Stage 6 — Observation and alerts

**Result: partially functional.** E/R/X/F/O/S gates pass for disclosure of
current resistance, decision thresholds and enabling tools; two quality
defects remain: the resistance magnitudes carry no provisional/provenance tag
(WR-03) and the resistance-limit rejection/enabling tool does not name the real
recovery path (WR-05).

## Evidence matrix

| Disclosure | Source symbol | Evidence class |
|---|---|---|
| Current resistance after a pass | `observe-alerts.ts:4010–4049` `sprayResistance` (`basis: 'persisted-state'`, `settlementInput: true`) | source-verified |
| Scouting resistance + ladder | `field-work.ts:988–1014` (`resistance`, `resistanceLimit`, `resistanceVisiblePressure`, `weedLadder`, `weedLadderSource`, `weedLadderNote`) | source-verified |
| Field-status weed risk + alerts | `observability.ts#weedRiskView` (444–492): `WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_LIMIT`, `WEED_RESISTANCE_BUILDING`, `HERBICIDE_CARRYOVER_HIGH`, each with `enablingTool` | source-verified |
| Spray gate code/resistance limit | `field-work-resistance.ts#sprayThresholdBlock` → `RESISTANCE_LIMIT` (259) / `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` (165–192) | source-verified |
| Result-code registration | `tool-codes.ts:295,636,778,881` (`RESISTANCE_LIMIT`, `WEED_RESISTANCE_LIMIT`) | source-verified |
| Provisional tag on resistance magnitudes | **absent** — `sprayResistanceDecision` returns `{resistance, blocked}` only; no `provisional`/`basis` on `weedRisk` resistance | source-verified (gap) |
| Recovery hint on resistance limit | **misleading** — `enablingTool: 'scout_field'` on both `RESISTANCE_LIMIT` (`field-work-resistance.ts:262`) and `WEED_RESISTANCE_LIMIT` (`observability.ts:463`); scouting cannot reduce resistance | source-verified (gap) |
| Next enabling tool for weed work | `start_work_order` / `activate_work_order` / `spray_field` are registered and discoverable | source-verified |

## Complete trace

- **Exposed:** `scout_field` (field_work), `get_field_status` (observe, `'*'`),
  `get_observation` (observe, `'*'`) and `start_work_order`/`activate_work_order`
  (scheduler) are single-registered, provider-visible tools.
- **Reachable:** `get_field_status` and `scout_field` are readable in any
  phase; the spray/weed work tools are gated by phase and binding, with alerts
  naming them (e.g. `activate_work_order` on proposed orders).
- **Executed:** `buildObservation` (`observe.ts#buildObservation`) assembles
  per-field `fieldDecisionProjection` from `observe-alerts.ts`, which calls
  `fieldMoaResistance` and `fieldMoaResistance`-derived `sprayResistance`.
- **Effective:** observations are read-only; the disclosure numbers are the
  same engine helpers settlement uses (`fieldMoaResistance`,
  `weedStageFromSeedbank`, `weedLadderCostOrdering`), so the agent sees state
  rather than a parallel number.
- **Observable / recoverable:** `WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_BUILDING`,
  `WEED_RESISTANCE_LIMIT`, `HERBICIDE_CARRYOVER_HIGH` and `SCOUT_REQUIRED` give
  specific codes and enabling tools. However the resistance-limit hint points
  at `scout_field`, which does not lower resistance (WR-05).
- **Settled / durable:** the readouts are derived from persisted orders/state;
  no posting. `basis`/`settlementInput` labels distinguish persisted truth
  (`settlementInput: true`) from advisory projections (`false`).
- **Repeatable:** deterministic from state. No runtime probe.

## Findings

- **WR-03 (Low):** resistance magnitudes are provisional (`estimate/low`
  constants such as `RESISTANCE_SAME_MODE_TRIP`, `+0.15`, `+0.05`,
  `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06`) but the agent-facing readout
  does not tag them provisional. Low, localized disclosure drift.
- **WR-05 (Medium):** `RESISTANCE_LIMIT` / `WEED_RESISTANCE_LIMIT` publish
  `enablingTool: 'scout_field'`, which cannot reduce a built-up same-mode
  resistance; the actual recovery is completed mechanical weed passes
  (`MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` each) via
  `start_work_order operation=weed` + `activate_work_order`. Material agent
  friction / misleading recovery path.
