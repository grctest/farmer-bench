# Stage 4 — Copper safety (sheep `mineral-mix` vs `sheep-mineral`)

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✗ — **partially functional** because the minerals path does not stamp the nightly copper dose key, so the same dose can be applied twice. Claims **source-verified**.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `manage_livestock action=minerals` with `inventoryLotId` naming a `mineral-mix` or `sheep-mineral` kg lot; `assess_copper_risk` read tool; `manage_livestock action=feed` with `allowHazard:true` for the hazard path. |
| Exact schema | `assess_copper_risk` provider schema from generated fallback admits `herdId`/`herd_id`, `productId`/`product_id`, `quantityKg` (`w3-read-tools.ts#assessCopperRiskTool`, order 2.02, `observe`, `readOnly:true`, phase `*`). `manage_livestock` admits `inventoryLotId`, `quantityKg`, `allowHazard` via `COMMON_TOOL_ARG_KEYS`. |
| Registration / availability | `assess_copper_risk` registered once in `w3ReadToolEntries` (spread into `observabilityToolEntries`, `lat.md/tool-catalog.md`, `committed-artifact`). `manage_livestock` as stage 3. No standalone copper mutation tool; mutation goes through `manage_livestock`. |
| Handler | `mineralsFollowup` (`registry-livestock-followups.ts` lines 770–863) calls `assessCopperPoisoning` then `applyCopperPoisoning` for a poisoned sheep dose and posts the vet fee (`veterinary` debit / `cash` credit, lines 784–803). Feed path `feedLivestock` (`registry-livestock.ts` lines 746–793, 933–997) does the same with `allowHazard:true` and stamps `copperDoseStamps`. |
| Engine mutation | `assessCopperPoisoning` (`livestock-nutrition.ts#assessCopperPoisoning`, lines 558–635): only sheep (`copperSpeciesTolerance`) on a copper-bearing product whose `speciesScope` excludes sheep; dose severity = `min(1, doseMgPerHead / COPPER_TOXIC_MG_PER_HEAD)`; deaths = `floor(head * severity * 0.2)`; infected ≤100 head; vet cost `5000 + 750*head`; `withdrawalDays = COPPER_TOXICITY_WITHDRAWAL_DAYS = 28`, `withdrawalTicks = 112`. `applyCopperPoisoning` (lines 781–903) removes head/value, docks health, records a `TreatmentRecord` (or stamps per-head individuals with `withdrawalUntilYearIndex/Day`), and flags `copperAttributionCapped` above `COPPER_DOSING_PER_HEAD_CAP=100`. `assessCopperRisk` (lines 675–699) normalizes species so a sheep alias gets `recommendedProductId:'sheep-mineral'`. |
| Scheduler / Night caller | `applyNightlyCopperDose` (`livestock-nutrition.ts#applyNightlyCopperDose`, lines 926–978) is called from `livestock-tick.ts` lines 1948–1958. It requires species `sheep`, a persisted active feed lot whose product has copper outside the sheep scope, and `herd.minerals.inventoryKg > 0`; dedupes on `copperDoseStampKey(lotId, yearIndex, day)` in `herd.copperDoseStamps`. **The minerals-tool path never writes this stamp** — CN-H. |
| Persisted state & invariants | `herd.treatments[]` with unique `TRT-<groupId>-<tick>[-suffix]` ids (`livestock-health.ts#recordTreatment` line 166); `herd.copperDoseStamps` bounded/unique (`invariants-livestock.ts` lines 169–180); `copperAttributionCapped` flag. Withdrawal math `withdrawalTicksRemaining = max(0, start + withdrawal - currentTick)` (`livestock-health.ts`). |
| Observation / alert | `assessCopperRisk` published by `observe-alerts.ts` lines 3187–3204 and `observe.ts` line 3551; `copperAttributionDisclosure` (lines 755–775) publishes cap/affected/flock/group withdrawal; `get_food_safety_status` publishes countdowns (`lat.md/tool-catalog.md`, `committed-artifact`). |
| Ledger / NAV | Vet fee posted synchronously in `mineralsFollowup`/`feedLivestock`; Night path posts none by design ("the minerals handler already bills the visit", `livestock-tick.ts` line 1946). Death/value removal via `applyCopperPoisoning` writes down head/value once per application — hence a duplicate application writes down twice. |
| Exact source symbols | `livestock-nutrition.ts#assessCopperPoisoning`, `#applyCopperPoisoning`, `#assessCopperRisk`, `#copperSpeciesTolerance`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS`, `#COPPER_DOSING_PER_HEAD_CAP`, `#applyNightlyCopperDose`, `#copperDoseStampKey`, `#copperAttributionDisclosure`; `registry-livestock-followups.ts#mineralsFollowup`; `livestock-tick.ts` line 1948; `livestock-sale-gate.ts` line 648; `food-safety.ts#matchingWithdrawalActive`. |
| Evidence class | `source-verified` |

## Evidence matrix

| Material claim | Evidence class | Source | Result |
|---|---|---|---|
| Species/product gate: only sheep on cattle mineral-mix poison | source-verified | `copperSpeciesTolerance` + `assessCopperPoisoning` 577–587 | Confirmed |
| `assessCopperRisk` + 28-day withdrawal live | source-verified | `livestock-nutrition.ts` 95, 675–699; CN-C | Confirmed (resolved) |
| Vet cost, deaths, disease introduction applied | source-verified | `applyCopperPoisoning` + `mineralsFollowup` ledger | Confirmed |
| Withdrawal blocks products and outlets | source-verified | `livestock-sale-gate.ts#livestockSaleGate` 648–665; `food-safety.ts#matchingWithdrawalActive` 97–105 | Confirmed |
| One dose settles once across tool and Night | source-verified | only the feed path writes `copperDoseStamps` (registry-livestock.ts 945–952); minerals path does not | **No — CN-H (High)** |

## Stage verdict

Partially functional. All single-dose outcomes are correct and the withdrawal gate is authoritative, but the persona's stated minerals path can poison a sheep flock twice for one physical dose. See CN-H.
