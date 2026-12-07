# Stage 2 — Routing

Question: does `yardRunoffRouting` derive a conveyance share from rain and containment,
not a caller flag?

Verdict: **Partially functional.** The helper derives risk from rain and nutrient load and
is gated by containment, but all inputs are caller flags and the live caller never sets them.

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Helper | `yardRunoffRouting` (`src/farmbench/engine/tile-drainage.ts:686-708`) | source-verified |
| Gate | `if (!input.yardRunoffTowardDitch || input.contained) return { routedToDitch: false, contaminationRisk: 0 }` (`tile-drainage.ts:695-697`) | source-verified |
| Risk formula | `min(1, 0.3 + rainMm/50 + nutrientLoad/100)` (`tile-drainage.ts:699-702`) | source-verified |
| Caller | `drainageNightEffects` (`tile-drainage.ts:748-788`, yard leg `:775-782`) | source-verified |
| Live Night caller | `advanceDrainageNight` (`automation.ts:284-393`) ← `runNightAutomations` (`:492-505`) ← `scheduler/index.ts:2100-2106` | source-verified |
| Defaults | `yardRunoffTowardDitch ?? false`, `contained ?? true` (`automation.ts:312-313`) | source-verified |
| Nutrient authority | `useRunoffAuthority` gate (`automation.ts:297-304`) never set true | source-verified |
| Source symbol | `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` | source-verified |

## Per-stage trace

- Tool/schema: no tool accepts a containment or ditch-direction input.
- Registration: none.
- Handler: pure helper; `contaminationRisk` rises with rain and nutrient load.
- Engine mutation: `drainageNightEffects` returns the routing but mutates no ledger.
- Night caller: `runNightAutomations(state, clock, seed)` is called with no fourth argument,
  so containment is `undefined`; the defaults make routing a no-op every night.
- Persisted state: nothing records the yard's containment.
- Observation: if routing ever fired, a `YARD_RUNOFF_TO_DITCH` notice would be appended
  (`automation.ts:373-390`).
- Ledger/NAV: none.
- Evidence class: source-verified.

## Notes

- The risk is a real function of rain and nutrient loss, but the agent cannot influence
  `yardRunoffTowardDitch`/`contained`, so there is no decision to make. This is F78-1.
- `runoffForField` nutrient loss is only joined when `useRunoffAuthority` is true
  (`automation.ts:297-304`), which never happens, so the nutrient term is always 0. F78-4.
