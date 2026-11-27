# Stage 5 — Health, mortality and biosecurity

**Stage verdict: Partially functional.** The 0.005 daily base rate is applied every stocked Night to a persisted survival percentage and is observable before harvest; it never reduces the persisted fingerling count, never creates a disposal cost, and has no disease/treatment state.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | Health/survival visible via status and observation; no treatment tool exists | `crop-animal-expansion.ts:543-568`; `observe-views.ts:2343-2355` |
| Reachable | Pass | Health begins at 100 on stocking; nightly drift and mortality are automatic | `animal-enterprises.ts:539-549,357-390` |
| Executed | Pass (survivalPct) / Fail (count) | `survivalPct *= (1-mortality)` each Night; `fingerlings` unchanged | `:374-378`, `:383-389` |
| Effective | Partial | Health and survival change graded harvest weight/grade; no negative count; no disease or biosecurity failure seam | `:607-619` |
| Observable & recoverable | Pass | `POND_HEALTH_ALERT` when survival <70 or health <60; `healthPct`/`survivalPct` in status | `:400-403`; `:254-272` |
| Settled & durable | Partial | Health/survival persist across ticks and year index; no disposal posting or dead-fish receivable rejection | `:407-411` |
| Repeatable & economical | Fail (mass balance) | Deaths are a percentage until harvest, never integers removed from the pond; no recovery from a disease/water collapse beyond care's +10 health | `:375-378`, `:692` |

## Full trace

- **Public tool / exact schema.** `get_fish_pond_status` (`phase '*'`, no args), `manage_fish_pond` (`action`,`pondId`), `harvest_fish_pond` (`action`,`pondId`, optional `workOrderId` **not in the provider-facing generated schema** — stage 6). No `treat_fish`/`dispose_mortality` tool is registered.
- **Registration / availability predicate.** Single fish entries; no predicated exposure; provider-visible. `registry.ts:380-441,498-522`.
- **Handler.** Stock seeds `healthPct:100, survivalPct:100` (`:545-546`); Night `advanceAquacultureNight` computes health and survival (`:369-378`); care bumps health (`:690-695`); harvest reads `fishPondStatus` (`:605`).
- **Engine mutation.** `healthPct = clamp((prev ?? 100) + (caredRecently ? 3 : -2), 30, 100)` (`:369-372`); `stress = (100-health)/100 + (weatherDraw<0.2 ? 0.5 : 0)` (`:373`); `mortality = 0.005*(1+stress)` (`:374`); `survivalPct = clamp(prev*(1-mortality), 40, 100)` (`:375-378`). The `fingerlings` field is copied unchanged by the pond map (`:383-389`). `growthDays` still advances when health ≥ 50 (`:379-382`).
- **Scheduler / Night caller.** `systems.ts#createAquacultureSystem:114-124`; `tick.ts:34,103` asserts invariants after the tick.
- **Persisted state + invariants.** `healthPct`/`survivalPct` at `animal-enterprises.ts:158-159`; `assertExpansionState` (`invariants-extra.ts:164-178`) checks only acres and fingerlings; health/survival bounds are enforced only by the night clamp, not by the persisted-state guard. `assertStateInvariants` (`invariants.ts#assertStateInvariants`) therefore cannot catch a hand-edited survival > 100 or < 0.
- **Observation / alert.** `POND_HEALTH_ALERT` message names the non-existent tool `care_for_fish_pond` (`observe-alerts.ts:1143`); `salesAlertEnablingTool` maps `pond:` health alerts to the real `manage_fish_pond` (`:1568-1571`). Health/survival published by `fishPondStatus` (`:269-270`).
- **Ledger / NAV settlement.** Mortality has no ledger posting. `harvestFishPond` uses `surviving = round(fingerlings * survivalPct/100)` (`:607`) to reduce saleable weight; no receivable is created for dead fish anywhere (`sellFish` only reads `productId==='fish'` lots, `:749-752`). Health reaches cash only through `fishGrade(pond.healthPct)` at harvest (`:614`).
- **Exact source symbols / evidence class.** `source-verified`: `animal-enterprises.ts#advanceAquacultureNight:357-411`, `#fishGrade:245-251`, `#careForFishPond:680-738`, `#harvestFishPond:607-619`; `observe-alerts.ts:1125-1146,1562-1572`. `committed-artifact`: `lat.md/livestock-systems.md` documents disease/quarantine helpers for herds, none of which are called for fish (grep of `animal-enterprises.ts` shows no import). `runtime-probed: none`.

## Arithmetic (source-derived)

With perfect care (`healthPct=100`, weather draw ≥0.2) `mortality = 0.005`, so 120 nights give survival `0.995^120 ≈ 0.548` (54.8%). With no care (`healthPct` drifts to the 30 floor, stress ≈0.7) mortality ≈0.0085/night, survival floor 40%. The count stored in `fingerlings` is unchanged in both cases; only `survivalPct` falls. A "dead-fish sale" guard therefore exists only as the arithmetic absence of a lot — there is no explicit rejection code, and no disposal cost.

## Stage-specific findings

- **FP-04 (High)** — persist integer mortality, post disposal cost, bound health/survival in `assertExpansionState`, and reject dead-fish receivables explicitly.
- Siting/weather consequence of mortality is covered by FP-11; phantom care tool name by FP-08.
