# Stage 4 - Growth window

Verdict: **Fully functional** on the canonical tick path.

Goal: the 120-day growth, mortality/survival, health, season notices and year-boundary arithmetic advance through the canonical system, with no double advance.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Night engine | `advanceAquacultureNight` (`src/farmbench/engine/animal-enterprises.ts`) | source-verified |
| Canonical caller | the aquaculture system is part of the standard set assembled by `createStandardSystems` (`src/farmbench/engine/systems.ts`) and named in `standardSystemNames`; `runTick` enforces order (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`) | source-verified (doc + symbol) |
| Separate night tool | no pond tool calls `advanceAquacultureNight` directly (the tools are build/stock/care/harvest/sale/status/manage) | source-verified |
| Growth | `FISH_GROWTH_DAYS` 120, `FISH_LB_PER_FINGERLING` 1.5 | source-verified |
| Supply sharing | finite well/allocation supply shared across stocked ponds; ration stress distinguished from water shortage | source-verified (doc + symbol) |
| Year boundary | clock arithmetic uses absolute year/day, pond opened year retained | source-verified |

## Gate results

- Exposed/reachable/executed: pass - one caller (the tick system).
- Effective: pass - weight/health/mortality advance.
- Observable: pass - pond notices.
- Settled/durable: pass - state persists across ticks and year boundary.
- Repeatable: pass - cycle can restart after harvest.
- No double advance: pass - tools never call the Night function.

No findings at this stage.
