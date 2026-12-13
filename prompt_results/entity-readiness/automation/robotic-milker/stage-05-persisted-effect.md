# Stage 5 - Effect on persisted state

**Verdict: Partially functional.** The effect is honestly stamp-only (RM-02 is a documented limitation, not an overclaim), but it stamps non-productive herds and always reports work (RM-M1).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Branch dispatches | Pass | source-verified | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (801-847), `robotic_milker` -> `autoMilking` (812-813) |
| Scoped to dairy herds | Pass | source-verified | `scopedHerds(state, linkedId, herd => herd.speciesId === 'dairy_cow')` (309-313); unlinked means every dairy herd (81-90) |
| Persisted mutation | Pass | source-verified | `missedMilkings: 0`, `lastMilkDay`, `lastMilkYear` written to `state.livestock` (315-328) |
| No milk lot minted | Pass (honest) | source-verified | no inventory write in `autoMilking`; the tool and docs say so (`operations.ts:806-810`; `lat.md/scheduler.md:94`) |
| Named downstream read | Pass | source-verified | next Night `src/farmbench/engine/livestock-tick.ts:1027-1044` computes `missed` from `lastMilkDay`/`milkingsToday`, feeds `mastitisRiskFromMissedMilking`; `src/farmbench/engine/livestock-tick-helpers.ts:525` applies `missedMilkingFactor` to milk yield (`dairy-operations.ts:171-180`) |
| Cash-out still gated | Pass | source-verified | collect requires a parlor or serviced robot (`tools/livestock/registry-livestock.ts:1282-1285`) and still applies withdrawal/SCC/tank/residue gates |
| Only productive herds stamped | **Fail** | source-verified | `autoMilking` ignores `head` and dry-off (`dairyDryOffDue`); it stamps every dairy herd (309-328) |
| `applied` reflects real work | **Partial** | source-verified | the map always builds a new state, so `effect.state !== state` is true and `didWork`/`applied` is true whenever a dairy herd exists (`automation.ts:188-222`) |

## Trace

Night: robot runs -> stamps missed/last-milk per dairy herd -> livestock system later that same Night recomputes `missed` from the stamps -> yield and mastitis formulas consume it. Collect (day) is the only path that creates a milk lot and posts cash.

## Defect

**RM-M1 (Medium).** Restrict the stamp to lactating herds with `head > 0` and return the input state when nothing changed, mirroring `autoVentilation` (`automation-effects.ts:388-390`). Positive regression: a dry or zero-head herd is untouched and the asset does not wear. Negative: a lactating herd still gets `missedMilkings: 0` and full yield.
