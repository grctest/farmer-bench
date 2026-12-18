# Stage 5 — Neonatal

**Verdict:** **Partially functional.** The two-day colostrum window, reserve accounting, mineral balancing, copper-withdrawal gating, cold/wet exposure and Night neonatal mortality are live and share state-derived authorities. Defects: copper can be applied twice (CW-H3), colostrum has no cash trace (CW-M2) and is non-idempotent on retry (CW-M3), two observation/schema hints are drifted (CW-L1/CW-L2).

**Evidence frame:** seed `1`; `realism_v1`; `individual`; newborn stamp from calving; 365-day horizon; no runtime probe.

## Complete trace

| Gate | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `give_colostrum` (foundation order 132, domain `livestock`, phase `M/A/E` via management wrapper) and `manage_livestock action=colostrum|give_colostrum|feed_colostrum` are registered; `action=minerals` (`mineral`, `mineral_supplement`, `supplement_minerals` aliases) and `shelter`/`microclimate`/`lambing_prep` are advertised. Neither tool schema declares `litres`/`litresPerCalf` (**CW-L2**). | `tools/registry/foundation.ts` (179–186); `registry-livestock.ts#DIRECT_LIVESTOCK_CHORE_ACTIONS` (219–246); `registry-livestock-followups.ts#FOLLOWUP_HANDLERS` (1611) | source-verified (schema introspection) |
| Reachable | Colostrum handler requires `colostrumStatus.windowOpen` (`ageDays 0..2`, negative ages stay closed); minerals requires a `mineral-mix`/`sheep-mineral` kg lot and positive quantity within lot stock; copper/withdrawal gates are state-derived. | `livestock-nutrition.ts#colostrumStatus` (382–404); `registry-livestock-followups.ts#mineralsFollowup` (688–742) | source-verified |
| Executed | `giveColostrum` reads `litres`, `calves`, `litresPerCalf`; capacity `floor(min(available, requested)/litresPerCalf)`; writes `reserveL`, `calvesFed`, `calvesMissed`, last-fed stamp. `mineralsFollowup` debits the inventory lot, applies `supplementMinerals`/`mineralBalancingDose`/`setMineralDeficiencies`, then `assessCopperPoisoning` + `applyCopperPoisoning` synchronously with a vet-fee ledger pair. | `livestock-nutrition.ts#giveColostrum` (465–533), `#mineralBalancingDose` (316); `registry-livestock-followups.ts#colostrumFollowup` (939–993), `#mineralsFollowup` (688–829) | source-verified |
| Effective | Mortality cover uses `colostrumMortalityInputs` → `neonatalCover = calvesFed/newborns` and `newbornShare = newborns/head` capped 0..1; a missed colostrum window raises nightly loss. Copper toxicity applies health/death/withdrawal (`COPPER_TOXICITY_WITHDRAWAL_DAYS=28`) and is enforced at sale via the shared gate. Cold/wet newborn alert from `assess...` comparators. | `livestock-nutrition.ts#colostrumMortalityInputs` (406–421), `#assessCopperPoisoning` (558); `livestock-tick-helpers.ts` (330–334, 461); `observe-alerts.ts` (1787–1812) | source-verified |
| Scheduler/Night | Live neonatal mortality runs **only** through `livestock-tick-helpers.ts#settleMortality` → `livestock-reserves.ts#dailyMortality` + `neonatalMortality` (C-01 resolved — no `mortalityCheck` shim). Night copper: `livestock-nutrition.ts#applyNightlyCopperDose`, called from `livestock-tick.ts`, deduped solely on `copperDoseStamps`. | `livestock-tick-helpers.ts` (387–481); `livestock-nutrition.ts#applyNightlyCopperDose` (926–978) | source-verified |
| Persisted/invariants | `colostrum` seam (reserveL, calvesFed/Missed, birth/fed stamps), `copperDoseStamps`, treatment/withdrawal records, inventory lots; `assertLivestock` bounds reserveL, calvesFed/Missed and stamps. | `state/invariants-livestock.ts` (169, 293–311) | source-verified |
| Observation/alert | `COLOSTRUM_WINDOW_OPEN` alert names `give_colostrum`; `colostrum:window:*` alert names `give_colostrum`; `newborn:cold_wet:*` names shelter/dry bedding; mineral-deficiency alert names unregistered `supplement_minerals` (**CW-L1**). | `foundation.ts` (527–537); `observe-alerts.ts` (3158–3166, 3178–3183) | source-verified |
| Ledger/NAV | Colostrum moves no cash/inventory and posts no ledger entry (**CW-M2**). Minerals debits the inventory lot and posts one vet fee on copper toxicity; **Night re-applies toxicity against the same physical dose because the tool never stamps the dose key (CW-H3)**. | `registry-livestock-followups.ts#colostrumFollowup` (973–982), `#mineralsFollowup` (784–803); `livestock-nutrition.ts#applyNightlyCopperDose` (951–977) | source-verified |
| Repeatable/economical | A within-window retry with no reserve increments `calvesMissed` and writes a `missing` audit row (**CW-M3**); a same-day same-lot minerals retry applies a second synchronous poisoning (**CW-H3**); dispatcher idempotency keys include `roundsUsed`, so later-round retries re-execute. | `livestock-nutrition.ts#giveColostrum` (492–515); `dispatcher.ts#idempotencyKey` (922–940) | source-verified |

## Findings touching this stage

**CW-H3 (High)** · **CW-M2 (Medium)** · **CW-M3 (Medium)** · **CW-L1 (Low)** · **CW-L2 (Low)** · **CW-L7 (Low)**.

## Gate result

Exposed **PARTIAL** (`litres` keys) · Reachable **PASS** · Executed **PASS** · Effective **PARTIAL** (double copper, retry accounting) · Observable **PARTIAL** (dead hint) · Settled **FAIL** (no cash trace / double settlement) · Repeatable **FAIL**.
