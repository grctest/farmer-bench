# 05 — Tool exposure: are the advice and information-value tools registered and reachable?

**Requirement:** `infoAdviceToolEntries` and `infoValueToolEntries` must register reachable tools that surface these signals.

## What works (source-verified + runtime-probed)

### Registration

- `src/farmbench/tools/registry.ts` imports `infoAdviceToolEntries` and `infoValueToolEntries` and spreads them into the full tool table (`...infoAdviceToolEntries`, `...infoValueToolEntries`), and also adds their names to the provider-visible name list.
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` registers `get_advice` (`order: 54`, `phase: '*'`, `readOnly: false` because paid reads charge cash/hours).
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` registers `list_sensors`, `get_strip_trials`, `set_marketing_plan` and `get_value_of_information` (`phase: '*'`).

### Dispatcher reachability

`availableTools(session)` on seed 1 day 1 morning contains `get_advice`, `get_value_of_information` and `get_observation`; `sell_spot` is correctly phase-gated to the evening. Evidence: `probes/probe-orientation.seed1.out` (`toolsExposed`).

- `get_advice` invoked with `{source:'market_analyst', topic:'price', crop_id:'corn'}` returned `OK` and a staged `signalRef` (`probes/probe-orientation.seed1.out`).
- `get_value_of_information` invoked with `{}` returned `OK` with the portfolio summary, empty calibration report and the sensor/subscription/scouting/trial/forecast pricing tables (`probes/probe-orientation.seed1.out` `VALUE_OF_INFORMATION`).
- `get_advice` also reads a delivered signal by `signalRef`: `probes/probe-signal-to-sale.seed1.out` proves the sale path consumed the same `signalRef` returned by the read.

### Provider-facing schema (signalRef is expressible)

`exportToolSchemas()` on the current tree exposes `signalRef` on `sell_spot`, `sign_marketing_contract` and `price_hta` (`signal_ref` on `price_hta`), and exposes `source`/`source_id`/`signalRef`/`adviceReadId`/`topic`/`crop_id` on `get_advice`:

- `src/farmbench/tools/input-schema-fallbacks.ts` (fallback arg keys for `get_advice`, `sign_marketing_contract`, `price_hta`, plus the shared `STRING_TOOL_ARGS` entry `signalRef`).
- Verified in the current tree (seed-independent schema check): `sell_spot` properties include `signalRef: true`, `quantity: true`, `crop: true`, `crop_id: true`, `lot_id: true`.

### Value-of-information is advisory-only

`get_value_of_information` never mutates sale state; it is a descriptive portfolio/readout. The prompt's "or advisory-only with no sale effect" description is accurate and expected: `lat.md/information-programs.md` labels the value-of-information readout as a score of interval coverage, and the sale effect belongs to `get_advice → sell_spot`, not to this readout.

## What is broken or missing

- No reachability defect found for `get_advice` or `get_value_of_information`.
- Minor: `sell_spot`'s generated schema exposes `lot_id` (snake_case) and `crop_id` but not the camelCase `lotId` alias, even though the handler accepts `lotId`/`lot_id`; an agent reading the schema can still pass `lot_id`. Evidence: schema dump on the current tree (see verification.md).
- `coveredBySubscription` field defect is tracked in F2; it is a value bug, not exposure.

## Live-caller chain

`tools/registry.ts` → `infoAdviceToolEntries` / `infoValueToolEntries` → `availableToolsForState` / `findTool` → `runner/dispatcher.ts#invokeTool` → handler `invoke`. `get_advice` handler → `adviceSource` / `adviceObservation` / `adviceSaleDecision`. `sell_spot` handler → `adviceSaleDecision` + `adviceSalePriceMultiplier`.

## Verdict for this stage

**Works.** Both tool registries are wired into the dispatcher and the advice-led sale argument (`signalRef`) is expressible in the provider-facing schema.
