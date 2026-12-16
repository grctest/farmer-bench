# Stage 2 - Mix design (inputs, mix_tmr, feed)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `order_input`, `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:610`) and `manage_livestock action=feed` are each registered once. |
| Reachable | pass | `mix_tmr` declares a closed `inputSchema` and needs hay, silage, grain and mineral lots plus a delivered `tmr_mixer`; `feed` is livestock-gated. |
| Executed | pass | Mixing persists the composition on a `tmr-ration` lot; feeding consumes `components`/`rationId` in integer kilograms. |
| Effective | pass | `src/farmbench/engine/livestock-ration.ts#evaluateRation` is consumed by `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (line 281) and by `livestock-nutrition`, `livestock-processing` and `observe-alerts` - it reaches gain, not only the response. |
| Observable / recoverable | pass | Missing components return `INSUFFICIENT_INVENTORY` with the missing list before any consumption. |
| Settled / durable | pass | Fuel/wear for mixing posts from machine state; lot quantities debit once. |
| Repeatable / economical | pass (technical) | Repeat mixes supported while inputs last. |

## Trace

- Tools: `order_input`, `mix_tmr`, `manage_livestock {action:'feed'}`.
- Registration: `inputsToolEntries`, livestock registry.
- Handler: `mix_tmr` in inputs.ts; `feedLivestock` (module-private, `src/farmbench/tools/livestock/registry-livestock.ts:516`, dispatched at `:3581`).
- Engine: `evaluateRation`, `SPECIES_RATIONS`, `TMR_COMPONENTS`.
- Night caller: `advanceHerdForTick` consumes the fed reserves.
- Persisted state: `tmr-ration` lot, herd reserves.
- Observation/alert: herd decision projection.
- Ledger/NAV: input purchases and fuel/wear.
- Exact symbols as above.

## Notes

`feedLivestock` is a tool-layer handler, not an engine export; the prompt cites it as an engine symbol. Low documentation drift (RF-04).
