# Stage 5 — Tool exposure — advice-rumour-price-signal farmer

**Status: WORKS — both registry entries are reachable; information-value is advisory by design.**

## What works
- `infoAdviceToolEntries` (`tools/registry/info-advice.ts:201`) registers `get_advice`; `infoValueToolEntries` (`tools/registry/info-value.ts:34`) registers `list_sensors`, `get_strip_trials`, `set_marketing_plan`, `get_value_of_information`. Both arrays are spread into the dispatcher at `tools/registry.ts:135-137`. (**source-verified**)
- `get_advice` persists a per-day source/topic request key so repeated reads dedupe (`DUPLICATE_ADVICE_REQUEST`) and a zero-cost read is not blocked by negative cash. (**source-verified**)
- Design anchor: `lat.md/information-programs.md#Advice and rumours`, `lat.md/tool-catalog.md`. (**source-verified**)

## Broken / missing
- `get_value_of_information` is a read/advisory surface with no direct settlement effect; the executed bridge lives only in `sell_spot` via an advice `signalRef`. (**source-verified**)

## Fix
- No wiring defect. Make the advisory boundary explicit in the tool description so agents do not expect value-of-information output to post cash.

## Evidence
- `tools/registry.ts` registry spreads; `tools/registry/info-advice.ts#infoAdviceToolEntries`; `tools/registry/info-value.ts#infoValueToolEntries`.
