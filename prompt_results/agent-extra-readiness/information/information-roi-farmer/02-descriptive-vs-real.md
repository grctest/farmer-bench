# Stage 2 — Descriptive vs real

**Question:** confirm `get_value_of_information` is descriptive only; identify the real purchase tools in `infoEconomyToolEntries`.

Docs: `lat.md/tool-catalog.md#Information, advice, and read-only diagnostics`, `lat.md/tool-plumbing.md#Tool plumbing#System tool groups#Information economy`, `lat.md/information-programs.md#Advice and rumours`.

## What works

- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` → `get_value_of_information` (order 85.5, domain `observe`, phase `'*'`) is a pure read. Its `invoke` (~L86–L211) returns `state` unchanged and `code: 'OK'`, with `data` = sensors/subscriptions/scouting/trialEstimates/forecastCalibration/pricing; it never calls `payCash`, `postLedgerEntry` or `withInfo`. Its description states "This is descriptive only."
- The same `infoValueToolEntries` array also re-exports three *real* economy tools under discovery names: `list_sensors` ← `get_sensors`, `get_strip_trials` ← `get_trial_results`, `set_marketing_plan` ← `record_marketing_plan` (`info-value.ts` ~L30–L42, L46–L76). Only `set_marketing_plan` mutates (marketing plan in the info seam); none of these is a purchase.
- The four prompt-named purchase tools are all in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`: `buy_sensor` (order 79), `subscribe` (80), `scout_field_visit` (81), `run_strip_trial` (82). Each handler validates an id against a closed catalog, checks `state.finance.cashCents`, checks owner hours, and posts cash (stage 3).
- Paid advice is a fifth purchase in a sibling group: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` → `get_advice` posts a `professional_fees`/`cash` ledger pair (~L628–L647) and stages a delayed signal.

## What is broken / missing for an AI agent

- The descriptive tool's payload has no machine-readable non-mutating marker. It relies on the prose description and on the caller comparing `stateHash` across calls; the dispatcher envelope (`src/farmbench/runner/dispatcher.ts#envelope`, ~L707–L753) carries `status/code/data/stateHash/navCents/rounds/availableTools` but no `stateChanged` or `mutation` field for ordinary results. An agent that scans result fields cannot prove to itself that the read was free.
- The naming overlap between `infoValueToolEntries` aliases and `infoEconomyToolEntries` originals (`get_sensors`/`list_sensors`, `get_trial_results`/`get_strip_trials`) is harmless at dispatch (unique names, frozen `TOOL_BY_NAME`) but offers no hint which entries are purchases.

## How to fix

1. Add `stateChanged: false` (or `mutation: false`) to the `data` payload of `get_value_of_information` in `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`, matching the dry-run `stateChanged` convention in `src/farmbench/tools/dry-run.ts#invokeDryRun`.
2. In the same `data.pricing` rows, add `kind: 'purchase'` to the four enabling-tool rows and `kind: 'advisory'` to the forecast row, so a schema-driven agent can distinguish spend from description without parsing descriptions.

No runtime probe was run; this stage is source-verified only.
