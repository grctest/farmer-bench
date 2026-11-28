# Stage 2 — Descriptive vs real

**Question:** confirm `get_value_of_information` is descriptive only; identify the real purchase tools in `infoEconomyToolEntries`.

## What works

- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` is a read-only descriptor: its `invoke` returns `state` unchanged and imports the real purchase implementations via `implementedTool` (`info-value.ts:18-30`). This confirms the suspected seam — the descriptive tool cannot itself buy anything. **[source-verified]**
- The real purchases live in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`: `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`, all spread into `TOOL_REGISTRY`. **[source-verified]**

## What is broken / missing

- No residual defect at this stage; the separation of description and purchase is by design. **[source-verified]**

## How to fix

- None at this stage. Keep `infoValueToolEntries` read-only and document that purchases occur only through `infoEconomyToolEntries`.
