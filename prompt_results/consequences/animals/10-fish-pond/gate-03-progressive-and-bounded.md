# Gate 3 - Progressive and bounded

Mortality, health decline and stalled growth must worsen under clamped rates with no
instant reset or unbounded integer.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night aquaculture pass; `manage_fish_pond` |
| Registration/availability predicate | At least one stocked pond |
| Handler | `advanceAquacultureNight` |
| Engine mutation | `healthPct = clamp(30..100, prior + (caredRecently ? +3 : -2) - (over ? 3 : 0) - resourceStress*5 - diseaseStress)`; `mortality = FISH_DAILY_MORTALITY_RATE * (1 + stress)`; `survivalPct = clamp(40..100, prior*(1-mortality))`; `growthDays` capped at `FISH_GROWTH_DAYS`; structure wear `clamp(2 + healthWear + shortageWear, 0..10)`/stocked Night |
| Scheduler/Night caller | `createAquacultureSystem` |
| Persisted state | Pond fields above; structure `condition`; `worstNightDeaths*` |
| Observation/alert | Mortality/health/oxygen/disease/water notices |
| Recovery action | Care (+3 health), ration correction, aeration, treatment, repair |
| Buyer/disposal gate | Dead stock is not saleable (no lot is minted for dead fish) |
| Ledger/NAV settlement | Disposal cents post `losses`/`cash`; structure wear prices into NAV |
| Exact source symbol | `animal-enterprises.ts#advanceAquacultureNight` (:867-1095) |
| Evidence class | source-verified |

## Assessment

**Pass with a caveat.** All rates are clamped and integer deaths are settled. The
`survivalPct` floor of 40 is a hard stop: once survival reaches 40, the count ratio
is 1 and deaths become 0, so a neglected pond cannot die out completely. That is a
published bound, not a bug, but it means worst-case loss is capped at 60% of the
stocked count rather than total mortality.
