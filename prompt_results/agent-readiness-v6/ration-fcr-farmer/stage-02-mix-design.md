# Stage 2 — Mix design

Persona question: can the agent acquire feed lots (`order_input`), build a `tmr-ration` lot (`mix_tmr`), and feed components so the ration score reaches gain rather than only the response?

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed | Pass | source-verified | `inputs.ts#inputsToolEntries`: `order_input` and `mix_tmr` (order 51.1, M/A/E, closed `inputSchema` with camel+snake aliases L604-644). `livestock.ts#livestockToolEntries`: `manage_livestock action=feed` description names `components`, `rationId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk` (L97). Provider schema admits these via `fallbackArgKeysFor` merging `COMMON_TOOL_ARG_KEYS` which includes V3 feed keys (`components`, `rationId`, `phase`, `bunkCmPerHead`, `moldRisk`, `transitionDays` at `input-schema-fallbacks.ts` L1044-1054) and `quantityKg` (V6, L1276). |
| Reachable | Pass (with prerequisites) | source-verified | `mix_tmr` is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts#availableToolsForState` L1048) so it is hidden until `hasDomain(state,'livestock')`; opening H-001 satisfies. Its handler requires a delivered, serviceable `tmr_mixer` wagon and hay/silage/grain/mineral-mix lots (`inputs.ts` L645-743). `order_input` reports `dueDay`/`etaTick` (lat.md/tool-catalog.md#Markets and logistics) — delivery is a prerequisite, not hidden state. |
| Executed | Pass | source-verified | `mix_tmr.invoke` persists composition/calibration on a `tmr-ration` lot (inputs.ts L744+); `feedLivestock` (registry-livestock.ts#feedLivestock L513) validates lot/catalog, computes `evaluateRation` (L640), persists `feedLot` seam (L970-989). |
| Effective | Pass | source-verified | `evaluateRation` → `herdDiscipline` (`livestock-husbandry.ts` L281) → `gainMultiplier` → `finalizeHerdTick` (`livestock-tick.ts` L553-559, `#finalizeHerdTick` consumes `discipline.gainMultiplier`). `evaluateRation`'s `outputMultiplier` is therefore a live production input, not response-only. |
| Observable / recoverable | Pass | source-verified | `herdRationProjection` (`observe-alerts.ts#herdRationProjection` L4074) re-runs the same `evaluateRation` on the persisted `feedLot.components`, publishes `missing`, `complete`, `completeness`, `outputMultiplier`, `forbidden`, `rationId`, `phase`, `feedDaysRemaining`, plus `switchPenalty` days-left/end date (L4121-4143). Incomplete feed is rejected with `enablingAction: 'feed'`, `optInArg: 'allowIncompleteRation'` (registry-livestock.ts L659-674). |
| Settled / durable | Pass | source-verified | Feed debits inventory value and credits herd reserve value in one handler; `fedTMRUntilDay/Year` persisted on the herd (registry-livestock.ts L990-996); ledger/NAV handled in stage 7. |
| Repeatable / economical | Pass | source-verified | `quantityKg` must be a safe integer >0 and ≤ lot quantity (registry-livestock.ts L576-586); each call debits real lots; dispatcher idempotency keyed on `callId`+content hash (`lat.md/tools.md#Dispatcher sessions`). |

## Full trace

- **Public tool/action + schema:** `order_input` (inputs domain), `mix_tmr` (inputs domain, order 51.1), `manage_livestock action=feed` (livestock domain, order 81). There is **no standalone public ration-scoring tool** — scoring is exposed through `herdDecisionProjection.ration` in observation and through the `feed` response.
- **Registration/availability predicate:** `TOOL_REGISTRY` assembled/sorted once (registry.ts L844), `TOOL_BY_NAME` duplicate check (L908); `mix_tmr` gated by `LIVESTOCK_ONLY_TOOLS` (L1041-1051); `get_livestock_guide` (phase `*`) publishes TMR components and prerequisites (`livestock.ts#livestockGuide` L29-83).
- **Handler:** `feedLivestock` (registry-livestock.ts L513); `mix_tmr.invoke` (inputs.ts L645).
- **Engine mutation:** `evaluateRation` (`livestock-ration.ts#evaluateRation` L195) — dairy TMR complete on persisted mix components (TMR_COMPONENTS = hay/silage/cattle-grain/mineral-mix, L92-97); forbidden SKU (e.g. `mineral-mix` for sheep, L77) makes ration non-complete with `FORBIDDEN_COMPONENT` and 0.5 multiplier (L222-239).
- **Scheduler/Night caller:** `herdDiscipline` (livestock-husbandry.ts#herdDiscipline L168) called from `advanceHerdForTick` (livestock-tick.ts L855); output folded into `effectiveDiscipline.gainMultiplier` (L931-945) and applied in `finalizeHerdTick` (L553-559).
- **Persisted state/invariants:** `HerdState.feedLot` seam (components, rationId, phase, bunkCmPerHead, lastRationChange*, rationOutputDebitPct) written at registry-livestock.ts L970-989. `assertStateInvariants` on commit/tick.
- **Observation/alert:** `herdDecisionProjection.ration` (above); ration-card notices from `herdDiscipline` (e.g. `incomplete ... ration (missing ...): growth checked`, L311-314).
- **Ledger/NAV settlement:** input purchases post ledger; feed value moves from inventory to `feedReserveValueCents` (registry-livestock.ts L904-915, L937-938); consumed reserve value is charged in `updateLivestock` (`livestock.ts#updateLivestock` L285-293) and NAV counts livestock and inventory buckets.
- **Exact source symbols:** `inputs.ts#inputsToolEntries`/`mix_tmr`, `livestock.ts#livestockToolEntries`/`#livestockGuide`, `registry-livestock.ts#feedLivestock`, `livestock-ration.ts#evaluateRation`/`#SPECIES_RATIONS`/`#TMR_COMPONENTS`/`#FEED_COMPOSITION_CATALOG`, `livestock-husbandry.ts#herdDiscipline`, `livestock-tick.ts#finalizeHerdTick`.

**Stage verdict: fully functional** — `evaluateRation` results reach gain via the persisted feedLot seam and the nightly discipline. **Evidence class: source-verified.** One Low finding (RF-03, thin feed-hazard composition catalog) is recorded in `findings-and-fixes.md` and is a hazard-recognition gap, not a mix-construction blocker.
