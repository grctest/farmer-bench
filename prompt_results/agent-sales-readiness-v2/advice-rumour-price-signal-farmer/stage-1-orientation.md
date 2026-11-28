# Stage 1 — Orientation — advice-rumour-price-signal farmer

**Status: WORKS — sources and rumours are visible before any sale.**

## What works
- `get_advice` (`tools/registry/info-advice.ts#infoAdviceToolEntries`, `:201-...`) lists sources/topics and stages a lag-delayed, fidelity-scaled read; its description enumerates price, yield, basis, HTA, options, supply shock, buyer reputation and weather topics. (**source-verified**)
- `get_observation` emits `rumours: seededBriefingRumours(...)` (`tools/registry/observe.ts:318`) with published confidence and staleness. (**source-verified**)
- `get_value_of_information` (`tools/registry/info-value.ts#infoValueToolEntries`) exposes the value-of-information read. (**source-verified**)
- Design anchor: `lat.md/information-programs.md#Information, programs, and insurance#Advice and rumours`, `lat.md/community-welfare.md`.

## Broken / missing
- Rumours are shown as observations with `stateChange:false`; they cannot themselves become a sale input (stage 4/6). (**source-verified**)

## Fix
- Keep the read path; if rumours are meant to be decision-usable, add a bounded rumour-to-signal bridge like the paid advice one.

## Evidence
- `tools/registry/info-advice.ts#infoAdviceToolEntries`, `tools/registry/observe.ts` rumours block, `tools/registry/info-value.ts#infoValueToolEntries`; `engine/info-network.ts#seededBriefingRumours`.
