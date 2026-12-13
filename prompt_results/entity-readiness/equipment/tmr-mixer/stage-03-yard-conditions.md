# Stage 3 - Best and worst yard conditions

**Verdict: Fully functional** (source-verified; one Low documentation drift).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Mud x2.5 (water >= 0.85), frozen x1.6 (< 2 C), forced x1.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | source-verified |
| Wear `min(5, hours x wearFactor x 0.1 x multiplier)` | `#applyMachineWear` | source-verified |
| Cold factor (source 4) vs warm 0.5 | `src/farmbench/engine/machinery-system.ts`; `#COLD_WEAR_MULTIPLIER`; `src/farmbench/tools/registry/inputs.ts` (`mix_tmr` wearFactor) | source-verified |
| Untrafficable pad refused unless overridden | `mix_tmr` (`PAD_UNTRAFFICABLE` when frozen/muddy and no `trafficOverride`) | source-verified |
| Frozen silage / soaked hay refused unless overridden | `mix_tmr` (`FEED_FROZEN`, `FEED_SOAKED`) | source-verified |
| Conditions recorded on the ration lot | `mix_tmr` (`tmrMix.pad`, `frozenSilage`, `soakedHay`); observation `src/farmbench/engine/observe.ts` (`tmrMixing`) | source-verified |

## Notes

- Best: firm dry pad, flowing silage, dry hay. Worst: muddy or icy pad, frozen silage, soaked hay - all refused by default, so a forced job is an explicit choice with a recorded consequence (`trafficOverride` persisted on the lot), not a hidden penalty.
- **TMR-F03 (Low)**: cold wear factor is 4 in source, not the prompt's 2.
- No yard scenario was probed.
