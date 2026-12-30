# 01 — Orientation

**Question:** does an agent see the spray ticket, weather stop rules and drift terms
before it commits a spray order?

## What works

- `get_observation` is phase `'*'` and publishes a per-field `sprayStop` view
  (`src/farmbench/engine/observe-views.ts:5786`, type at
  `src/farmbench/engine/observe.ts:2037`). On seed 1 day 1 the first field's view was:
  - `workWindowStatus: "open"`, `workWindowCode: "OK"`, `enablingTool: "manage_work_windows"`
  - `driftBand: { risk: 0.694, tolerance: 0.35, band: "high", requiredBufferM: 0 }`
  - `driftDecision: { proceed: false, code: "DRIFT_RISK_EXCEEDED", risk: 0.694, tolerance: 0.35 }`
  - `forecastBand`: tomorrow's central-80% band (`tMinC`, `tMaxC`, `precipMm`, `windMs`, …)
  - `windGate` is also derived from the crop's labeled products when a stand exists
    (`observe-views.ts:5803-5825`; absent on a bare field with no crop id).
- `get_spray_stop_status` is registered, available in the phase-`*` read surface and answers
  with a plain `fieldId` (`probes/probe-orientation.seed1.out`):
  `fieldId`, `weatherDay`, `resistanceTrajectory`, `workWindow.spray`,
  `stopRule: "stop when the cutoff is exceeded"`, `breach: { breached: false, reasons: [] }`.
- Related tools are available: `spray_field`, `get_crop_protection_label`, `get_drift_risk`.
- The stop rule is discoverable at booking time: `spray_field`'s description documents
  `stopRule {windKphMax, rainRisk}`, `mapRef`, `bufferM`, `rateCardId`, `readBack`
  (`src/farmbench/tools/registry/field-work.ts:347-360`). The provider schema exposes the
  snake_case spellings `stop_rule`, `map_ref`, `read_back`, `rate_card_id`; dispatch also
  accepts camelCase (`validationInputSchema`).

## What is broken or missing for an AI agent

**The read-only preview accepts only `fieldId`.** `get_spray_stop_status`'s description says
it "Accepts fieldId/field_id, an optional completionDay/completion_day (defaults to the
current day), and an optional stopRule with windKphMax/rainRisk"
(`src/farmbench/tools/registry/observability.ts:2973-3000`), but:

```
get_spray_stop_status { fieldId, completionDay: 118, stopRule: { windKphMax: 20, rainRisk: 2 } }
→ VALIDATION_ERROR: must NOT have additional properties (x2)
```

Root cause: generated read-tool schemas are filtered by
`src/farmbench/tools/registry.ts#readToolArgKeys` (line 352). It keeps only `...Id` keys that
match the description, keys in `READ_ARG_ALLOWLIST` (line 305), and
`ENV_READINESS_HANDLER_ARG_KEYS` that the handler records. `stopRule`/`stop_rule` and
`completionDay`/`completion_day` are in `TOOL_ARG_KEYS_BY_NAME['get_spray_stop_status']`
(`src/farmbench/tools/input-schema-fallbacks.ts:1257`, generated JSON) but not in either
keep-list, so the closed schema drops them. Consequence: an agent cannot preview a
hypothetical cutoff/day from the tool; it has to book a work order to learn the answer.

Additionally `get_spray_stop_status`'s handler only parses the camelCase `windKphMax` /
`rainRisk` members of the passed rule (`observability.ts:2990-3000`), unlike
`extractSprayTicketFields` which accepts snake and camel aliases. Fixing the schema without
fixing the parser would still silently ignore snake_case cutoffs.

## Fix

- Add `'stopRule'`, `'stop_rule'`, `'completionDay'`, `'completion_day'` to
  `READ_ARG_ALLOWLIST`/`ENV_READINESS_HANDLER_ARG_KEYS` in `src/farmbench/tools/registry.ts`
  (or give `get_spray_stop_status` a hand-written `inputSchema` like other structured read
  tools).
- In `src/farmbench/tools/registry/observability.ts#getSprayStopStatus`, parse
  `wind_kph_max` / `rain_risk` aliases too and echo the resolved `stopRule` in the answer.
- Regression test: invoke `get_spray_stop_status` through the dispatcher with a `stopRule`
  and a `completionDay` and assert the returned `breach` matches
  `sprayStopBreach`/`weatherForSprayStop` for that day.

## Evidence

- `probes/probe-orientation.seed1.ts` / `.out` (`runtime-probed`).
- `source-verified`: `observe-views.ts:5786-5875`, `observe.ts:2037-2055`,
  `observability.ts:2973-3060`, `registry.ts:305-365`, `field-work.ts:347-360`.
