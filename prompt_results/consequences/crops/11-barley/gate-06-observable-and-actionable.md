# Gate 6 — Observable and actionable (barley)

Verdict: **supported** with one timing caveat.

## Trace tuple

- Public read: `get_field_status` (stage, GDD, protein projection), `get_replant_advice`,
  `scout_field`, market/storage status.
- Handler: `observe.ts#buildObservation`, `observe-views.ts#harvestExplainView`,
  `pests.ts#cropSprayWindowAlert`, `observe-alerts.ts` (wet holding, silo heating, plow).
- Alerts verified: barley fungicide window opens 7 days before and closes 7 days after projected
  flowering at action pressure 0.16 (`pests.ts:1262-1270`); `enablingTool: 'spray_field'`.
  Wet-holding notice carries lot id and limit hours (`market-system.ts:540-548`); silo-heating
  notice carries realized bushels/cents and `manage_storage` (`market-system.ts:701-710`).
- Protein projection: `tools/registry/observability.ts:747-757` reuses the recorded program or
  `barleyProteinPctFromNitrogen`; because a pre-plant application is never recorded (BG-1), the
  projection also understates a pre-plant program.
- Deadline/severity/ids: the spray alert names field, pressure and deadline day; storage notices
  name lot id and loss.
- Recovery action reachable from the alert: yes for spray and storage.
- Buyer/disposal gate: not part of observation.
- Ledger/NAV: none from a read.
- Exact symbols: `pests.ts#cropSprayWindowAlert`, `observe.ts#buildObservation`.
- Evidence class: **source-verified**.

## Timing caveat

The DON risk that forces malting→feed at harvest is only disclosed as a lot field after harvest;
before that the agent sees a spray-window alert, not a projected DON index. The malting grade
decision is made at harvest completion, so the action window is the alert window, which is
published.
