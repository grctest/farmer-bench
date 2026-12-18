# Stage 7 — Action

**Question:** can the agent act on a critical alert through a real tool and settle it?

## Critical alert types and their remedy paths

Only three alert ids can be `critical` (see stage 2). Each is checked below against the registry and the engine.

### `PEN_HEALTH_ALERT` — resolvable

- Guidance: `requires: 'manage_livestock action:treat for the low-health cohort'`, `enablingTool: 'manage_livestock'` (`src/farmbench/engine/zone-observability.ts:523-526`).
- Tool: `manage_livestock` is registered (`src/farmbench/tools/livestock/livestock.ts:92`) and `treat` is in `MANAGE_LIVESTOCK_ACTIONS` (`src/farmbench/tools/livestock/registry-livestock.ts:3597-3602`).
- Settlement: `treatLivestock` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:987-1170`) posts the treatment, records per-head `withdrawalUntilDay` on treated animals and appends the herd treatment record. The alert's health input can therefore improve.
- Side effect worth knowing: the treatment creates a withdrawal, which raises `WITHDRAWAL_ACTIVE` `critical` for the withdrawal period (`zone-observability.ts:696-726`). Fixing one critical creates another for a bounded time; that is medically correct, but an agent that only minimizes alert count will see a paradox.

### `WITHDRAWAL_ACTIVE` — time-resolved, not tool-resolved

- Guidance: `requires: 'wait out withdrawal ticks or sell only clean head'`, `enablingTool: 'get_herd_status'` (`zone-observability.ts:527-530`).
- `get_herd_status` is a read-only foundation tool (`src/farmbench/tools/registry/foundation.ts:137`). Nothing in the tool registry clears a withdrawal; `withdrawalTicksRemaining` is clock-derived (`src/farmbench/engine/livestock-health.ts`).
- The real resolution is waiting, or selling animals that are not under withdrawal (`sell_product` / `manage_livestock`), which the sale gate enforces.
- This is defensible domain design, but the published `enablingTool` is an *explaining* tool, not an enabling one. See F-14.

### `ZONE_STRESS_ALERT` — dead end

- Guidance: `requires: 'scout_field on the stressed zone, then treat pest/disease pressure'`, `enablingTool: 'scout_field'` (`zone-observability.ts:518-522`).
- `scout_field` is registered (`src/farmbench/tools/registry/field-work.ts:699`) but is a read: it computes pressure components and advice, returning the same state.
- The zone pressure it reports is monotone and survives harvest (`src/farmbench/engine/crop-zone-commit.ts:1739-1787`, `src/farmbench/engine/crop-zones.ts:1429-1480`), so no tool in the surface can move it back below the 0.7 critical threshold. See F-01 in stage 6.

## Non-critical but high-consequence alerts

Spot-checked enabling tools exist and settle:

| Alert | enablingTool | Tool exists |
|---|---|---|
| `cash_flow:payable_wall` (`observe-views.ts:5311-5321`) | `project_cash_flow` | `src/farmbench/tools/registry/finance.ts:1197` |
| incident alerts (`src/farmbench/engine/emergency-response.ts:737`) | `respond_to_incident` | `src/farmbench/tools/registry/emergency-response.ts:47` |
| work-order breakdown (`observe-views.ts:4927-4929`) | `repair_machine` then `activate_work_order` | registered machinery/scheduler groups |
| queued order (`observe-views.ts:4939-4940`) | `get_action_capacity` | registered |

So the general pattern "alert → named tool → real settlement" holds for most alerts; the exception is the only *critical* zone-pressure alert.

## Multi-day sleep

`wake_in_days` sleeps are interrupted only by `criticalWakeAlerts`: critical `ZONE_STRESS_ALERT`, critical `PEN_HEALTH_ALERT`, or any `WITHDRAWAL_ACTIVE` (`src/farmbench/engine/realism/zone-observation.ts:89-117`, consulted at `src/farmbench/runner/phase-advance.ts:294,336`). Since no other producer emits `critical`, this is currently the complete critical set. It also means an unrelated future critical alert would not wake a sleep unless the wake helper is extended.

## What is broken or missing

### F-01 (High) the only critical pressure alert has no resolving action

See stage 6 for the full chain. In action terms: the alert names `scout_field`, the suggested treatment does not write zone pressure, and harvest does not clear it. The agent can only watch it forever or replace the zone plan through an unrelated path.

**Fix:** as in stage 6 (decay/clear on harvest and treatment; exclude fallow zones), plus a regression test that a treated or harvested zone drops below the warning threshold.

### F-14 (Low) `WITHDRAWAL_ACTIVE` names a read-only enabling tool

`ZONE_ALERT_GUIDANCE.WITHDRAWAL_ACTIVE.enablingTool` is `get_herd_status` (`zone-observability.ts:527-530`); the guidance's own `requires` text names the real remedies (wait or sell clean head). A text-only agent may call `get_herd_status`, see the same block, and loop.

**Fix:** keep `get_herd_status` as an explainer but add `resolvingTools: ['sell_product', 'manage_livestock']` to the guidance (or rename the field to `explainingTool`), and surface the sale-gate code so the agent knows which head is blocked.

## Assessment

Critical alerts act-able: **2 of 3** (pen health and withdrawal have real or clock-bound exits; zone stress does not). Named enabling tools that are only reads: **2** (`ZONE_STRESS_ALERT`, `WITHDRAWAL_ACTIVE`). No critical alert is a no-op notice in the cheap sense; the zone one is a genuine dead end.
