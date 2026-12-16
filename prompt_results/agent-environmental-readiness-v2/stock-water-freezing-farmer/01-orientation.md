# Stage 1 - Orientation

## What works (source-verified)

- Daily weather carries tMin and the forecast tool publishes 1-7 day bands, so the freeze threat is foreseeable.
- `get_herd_status` publishes water reserves, frozen fraction and the herd detail (reserve quality report), and `manage_water_ops action=status` returns the water system status including trough checks, heated troughs and frost arms.
- Paddocks carry `waterHeated` and water share; housing reads expose the paddock state.
- `effectiveWaterHeated({herd})` is the shared heating authority consumed by the husbandry pass and field-work irrigation reads (`field-work.ts` line 1878), so heated status has one source.

## Gaps for an agent

- The frozen share is shown after a check or a tick, not as a forecast ("tomorrow's tMin will freeze 75% of the trough") (Low).
- There is no single water-security card joining forecast, frozen share, reserve cover and heaters (Low).

## Verdict

**Exposed and functional**.
