# Stage 4 — Copper assessment and consequence

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✗ — **partially functional** (MC-01, High). All single-dose outcomes are correct; the minerals path does not stamp the persisted dose key, so a Night pass can settle the same physical dose twice. **source-verified**; no runtime probe.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | Read-only `assess_copper_risk` (`w3-read-tools.ts` order 2.02, observe, phase `*`, readOnly); mutation via `manage_livestock action=minerals` with `inventoryLotId` naming a `mineral-mix` kg lot (sheep) or `sheep-mineral` (safe). Sheep-mineral alias is accepted by product id, not a separate tool. |
| Exact schema | `assess_copper_risk` admits `herdId`/`herd_id`, `productId`/`product_id`, positive `quantityKg`; returns `assessment` from `assessCopperPoisoning` with `poisoned`, `severity`, `doseMgPerHead`, `deathsHead`, `withdrawalDays`, `withdrawalTicks`, `vetCostCents` (lines 574-594). `manage_livestock` admits `inventoryLotId`, `quantityKg` (stage 2). |
| Registration / availability | `assess_copper_risk` registered once via `w3ReadToolEntries` spread into `observabilityToolEntries` (line 2922). No standalone copper mutation tool; mutation is the minerals handler. |
| Handler | `mineralsFollowup` (`registry-livestock-followups.ts` 770-863): `assessCopperPoisoning` then `applyCopperPoisoning` (777-783); posts a balanced `veterinary` debit / `cash` credit for `vetCostCents` (784-803) and recomputes `finance.cashCents` from `accountBalanceCents` (816); commits `dosed.herd` (804-805); returns `COPPER_TOXICITY` informational code with deaths, dose, withdrawal, vet cost and optional `blockingTreatmentId` (832-861). **It does not write `copperDoseStamps` and does not check `copperAlreadyDosed`.** |
| Engine mutation | `assessCopperPoisoning` (`livestock-nutrition.ts` 558-635): only sheep (`copperSpeciesTolerance`, 125-142) on a copper-bearing product whose `speciesScope` excludes sheep; `doseMgPerHead = quantityKg × copperMgPerKg / head`; severity = min(1, dose/50); deaths = floor(head × severity × 0.2); `infectedHead` capped at `COPPER_DOSING_PER_HEAD_CAP` (100); vet = 5,000 + 750×head; withdrawal 28 days / 112 ticks. `applyCopperPoisoning` (781-903): aggregate branch appends a `TreatmentRecord`; individual branch stamps up to 100 animals with `diseaseId`/`withdrawalUntil*`; sets `copperAttributionCapped` and publishes `attributionDisclosure` above the cap. |
| Scheduler / Night caller | `applyNightlyCopperDose` (`livestock-nutrition.ts` 926-978) called from `livestock-tick.ts` line 1949 on Night. Requires sheep, active feed lot `feedLotId`/`feedQuality.sourceId` naming a copper lot outside sheep scope, and `herd.minerals.inventoryKg > 0`; dedupes **solely** on `copperDoseStampKey(lotId, yearIndex, day)` in `herd.copperDoseStamps`. The Night hazard path at `livestock-tick.ts` 1451-1483 also flags copper mismatch as a high-risk lot for quality/health/mortality. |
| Persisted state & invariants | `herd.treatments[]` (`TRT-<herd>-<tick>-copper-<qty>kg`, `recordTreatment` 145-173), individual `withdrawalUntilYearIndex/Day`, `herd.copperAttributionCapped`, `herd.copperDoseStamps` (≤16 unique keys, `invariants-livestock.ts` 169-180). Posting vet cost un-keyed: a repeat minerals dose posts a second vet fee. |
| Observation / alert | `assessCopperRisk` used by observe (`observe.ts#3551`), alerts (`observe-alerts.ts` 3187-3204, 4170-4195) and consultation (`consultation.ts` 934); observe-alerts 3205-3217 pre-warns sheep against cattle `mineral-mix`. `copperAttributionDisclosure` publishes cap/affected/flock/group withdrawal. |
| Ledger / NAV | Vet fee posted synchronously in the handler; Night path posts none by design (`livestock-tick.ts` 1944-1947). Death/value write-down via `applyCopperPoisoning` (795-807) feeds `livestockNavValueCents` (zone-observability.ts 321-362). Duplicate application writes down head/value twice for one physical dose. |
| Exact source symbols | `livestock-nutrition.ts#assessCopperPoisoning`, `#applyCopperPoisoning`, `#assessCopperRisk`, `#copperSpeciesTolerance`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS`, `#COPPER_DOSING_PER_HEAD_CAP`, `#copperDoseStampKey`, `#applyNightlyCopperDose`, `#copperAttributionDisclosure`; `registry-livestock-followups.ts#mineralsFollowup`; `registry-livestock.ts#feedLivestock` 755-761, 945-952 (correct stamp pattern); `livestock-tick.ts` 1451-1483, 1944-1958. |
| Evidence class | **source-verified** |

## Evidence matrix

| Material claim | Class | Source | Result |
|---|---|---|---|
| Sheep × cattle-mineral books toxicity, not a refusal | source-verified | `copperSpeciesTolerance` + `assessCopperPoisoning` 577-600; handler 770-783 | Confirmed |
| Health/head loss, vet cost, disease/withdrawal applied | source-verified | `applyCopperPoisoning` 795-835; handler ledger 784-818 | Confirmed |
| 100-head attribution cap published, not silent | source-verified | `copperAttributionDisclosure` 755-775; sale gate 316-318, 480-481 | Confirmed (detail-tier consequence is MC-02) |
| `assess_copper_risk` pre-dose read is live | source-verified | `w3-read-tools.ts#assessCopperRiskTool` + observe/alerts callers | Confirmed |
| Feed path stamps the dose key and guards repeats | source-verified | `registry-livestock.ts` 755-761, 945-952 | Confirmed |
| Minerals path stamps the dose key / guards repeats | source-verified | `mineralsFollowup` 770-863 has neither | **No — MC-01 (High)** |

## Stage verdict

Partially functional. A single minerals dose is correct, but the persona's chosen path (minerals) lacks the idempotency stamp that the feed path has, so with a copper-bearing active feed lot the Night pass applies a second poisoning. See MC-01.
