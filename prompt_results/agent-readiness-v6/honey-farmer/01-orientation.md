# 1 Orientation — honey

Evidence: source-verified.

| Tool | Exact source | What agent sees |
|---|---|---|
| `get_apiary_quality` | `tools/registry/foundation.ts:159` entry; handler `apiaryQuality:726` via `invokeE2:981,1079-1085` | per-colony grade/siting/forage/winter-risk + buyer standing + chain audit; `deriveSplitReady`/`deriveWinterRisk` (`bees.ts:333,344`) reach observation (lat `livestock#Apiary`) |
| `get_bee_treatment_guard` | `tools/livestock/bees.ts:19` order 41, phase `*` | miteLevel, healthPct, honeyKg, supersOn (state-derived when arg absent `:51-54`), condemns, withdrawalDaysRemaining, `honeySaleBlocked`, `lotHoldActive`, enablingTool harvest-before-treat vs treat (`:60-87`) |
| `manage_bees action=inspect` | `registry-livestock-bees.ts:177-201` | colonies + `apiaryObservationProjection` (bloom/water/dearth, settled grade) + condition block; unknown colony → `UNKNOWN_ID` |
| `get_observation` | `observe.ts#buildObservation` + `observe-views.ts` apiary sections | bloom calendar via `APIARY_BLOOM_CALENDAR` (`calibrated-livestock.ts`), buyer standing derived (`specialty-contracts.ts:104`), alerts w/ enabling tools (water/treat/requeen/split/feed in `bees.ts:866-960`) |
| `get_profit_levers` | `profit-levers.ts:21` | manage_bees levers (`profit-opportunities.ts:148,154`) — advice only |

Split/winter readiness are derived, not advisory-only: `createApiarySystem:968` → `updateColony:415` per tick; alerts issued from same seams. Caller-supplied `supersOn` in guard is explicit preview override, documented in description (`bees.ts:28`) and does not write state (read-only handler returns same state). Exactly one `manage_bees` registration: `tools/livestock/apiary.ts:46` order 82 (bees.ts registers only the guard) — lat `tool-plumbing#Bees and apiary` claim "registers manage_bees at order 41" is stale (HNY-V6-06 Low, shared doc drift).
