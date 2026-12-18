# Stage 5 — Tool exposure

**Question:** do `infoAdviceToolEntries` and `infoValueToolEntries` register
reachable tools that surface these signals?

**Verdict: PARTIAL.** Both groups are registered and reachable. The advice tool is
a real mutation surface; the value tool is descriptive and omits the advice
portfolio. Two signal rails are hidden from the provider schema.

## What the docs promise

`lat.md/tool-catalog.md` (Info, compliance, and systems) says `infoAdviceToolEntries`
sells priced advice with lag, subscriptions and fidelity and `infoValueToolEntries`
describes the value-of-information and subscription portfolio.
`lat.md/information-programs.md` says the value readout scores interval coverage
across weather and price forecasts.

## Registration and reachability

- `src/farmbench/tools/registry.ts` spreads both groups into `TOOL_REGISTRY`
  (registry.ts:144–146) and into `INFORMATION_DOMAIN_TOOL_NAMES` (registry.ts:221–229);
  `#providerVisibleTools` admits them (registry.ts:968–970).
- `get_advice` (order 54, phase `'*'`, `readOnly: false`) and
  `get_value_of_information` (order 85.5, phase `'*'`, read-only by its `get_`
  prefix) have no `available` gate, so `#availableToolsForState` returns them for
  every farm state (registry.ts:1054–1088).
- `get_value_of_information` is implemented in
  `src/farmbench/tools/registry/info-value.ts:78–213`. It reports sensors,
  subscriptions, scouting precision, trial confidence, forecast calibration
  (including interval coverage for weather and price) and pricing hints. It does
  **not** report advice sources, reads, pending or delivered signals, or their
  cost. It is `readOnly` in behaviour (no mutation) and explicitly "descriptive
  only".

## Argument-level exposure (the gaps)

Provider-facing schemas are the closed `inputSchema` built by
`src/farmbench/tools/registry.ts#fallbackInputSchema` (registry.ts:435–465) or
hand-written via `schemaWithExtraArgs`
(`src/farmbench/tools/registry/schema-extras.ts:17–43`, `additionalProperties: false`).
Dispatch validation may accept more (`validationSchemaFor`, registry.ts:260–279),
so a hidden key can work if guessed.

Seed-1 dispatcher probe:

```
price_hta providerSchemaKeysHasSignalRef: false
start_work_order providerSchemaKeysHasSignalRef: false
price_hta with signalRef -> UNKNOWN_CONTRACT {"contractId":"C-NOPE"}
start_work_order with signalRef -> VALIDATION_ERROR {"tool":"start_work_order","issues":[{"path":"","message":"must NOT have additional properties"}]}
```

- `price_hta`'s handler reads `signalRef`
  (`src/farmbench/tools/registry/markets.ts:687–695`) and passes it to
  `priceHtaContract` (`src/farmbench/engine/marketing-contracts.ts:726–781`), but
  the provider schema omits the key. `fallbackArgKeysFor('price_hta')` returns
  false for `signalRef`; the raw fallback table has no entry for it
  (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.price_hta`).
- `createOperationWorkOrder` resolves a `signalRef` for storm/heat signals and
  refuses a lightning window (`src/farmbench/tools/registry-work-orders.ts:991–1057`),
  and reads `adviceReads` for the harvest frost gate (`registry-work-orders.ts:1075–1099`).
  Yet `start_work_order`'s closed schema rejects `signalRef`, and the field-work
  tools checked (`plant_field`, `spray_field`, `harvest_field`) do not advertise
  it either (`src/farmbench/tools/registry/field-work.ts:298, 377, 654`).
  `get_advice`'s own description advertises that weather signals are "consumed by
  the work-order gate" (`info-advice.ts:273`) but never names an argument.
- `sell_spot` and `sign_marketing_contract` do advertise `signalRef`
  (verified by `fallbackArgKeysFor`), so the spot and basis rails are expressible.

## Delivered signals are write-only

`#advanceAdviceNight` stores up to 24 delivered signals in
`extendedSystems.infoNetwork.deliveredSignals` (`market-advice.ts:433–466`), but:

- `get_advice` with no arguments lists `adviceReads` and `pendingAdvice` only
  (`info-advice.ts:389–434`);
- the sales observation publishes only `lastPriceSignal` through
  `#adviceSignalView` (`src/farmbench/engine/observe-views.ts:1984–1993`,
  `market-advice.ts:693–740`);
- the only delivered-signal alert fires when a signal has already expired
  (`src/farmbench/engine/observe-alerts.ts:3080–3100`).

After delivery the agent must have remembered the `signalRef` it got at purchase.
`MAX_DELIVERED_ADVICE_SIGNALS` is 24 and `MAX_ADVICE_READS` is 16, so older
references also age out.

## What works

- Both tool groups are registered, phase-available and provider-visible.
- `get_advice` is a real state-mutating tool (cash, owner hours, persisted
  requests, reads and signals).
- The spot and basis rails accept the reference; the value tool is reachable.

## What is broken or missing for an AI agent

- No advertised argument for the HTA signal rail or the work-order weather rail.
- No listing of delivered signals; the agent has to carry references in memory.
- `get_value_of_information` never mentions the advice layer it is supposed to
  value.
- `get_advice` is `readOnly: false` (correct for the paid path), so it is excluded
  from reflection windows; the free status read is excluded with it
  (`src/farmbench/runner/dispatcher.ts` reflection gate).

## Fixes

- Add `signalRef` to `price_hta`'s schema (a `schemaWithExtraArgs` extra) and to
  the work-order tools that can consume a weather signal, or add a dedicated
  `attach_advice_signal` tool.
- Publish delivered signals (bounded, with topic, value, band, expiry and subject)
  in `get_advice` and in the sales observation.
- Add advice sources, reads, signals and costs to `get_value_of_information`.
- Add a free, read-only `get_advice status` mode that is admitted in reflection.

Related findings: F4, F5, F9, F10.
