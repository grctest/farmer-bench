# Stage 4 — Copper safety

## Stage verdict: Partially functional

Sheep dosed from `mineral-mix` are poisoned on a dose curve with vet cost, deaths, disease introduction and a 28-day withdrawal; `sheep-mineral` is clean, but the risk assessment is not exposed as a read-only tool.

## Scope

Trace sheep dosing from `mineral-mix` versus `sheep-mineral`, toxicity outcomes, vet cost, deaths, disease introduction and withdrawal gates.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock action=minerals` livestock `*`; copper read helper used by `w3-read-tools.ts:528` but no public `assess_copper_risk` tool | source-verified |
| Provider schema/fallback/aliases | `quantityKg`, `lotId`, `clearDeficiencies` admitted | source-verified |
| Dispatcher validation | lot and quantity checks as stage 3 | source-verified |
| Handler | `mineralsFollowup` calls `assessCopperPoisoning` then `applyCopperPoisoning`, posts vet cost, persists poisoning and returns outcome (registry-livestock-followups.ts:554-600) | source-verified |
| Engine | `assessCopperPoisoning` (livestock-nutrition.ts:463-534) triggers only for `speciesId==='sheep' && productId==='mineral-mix'`; `COPPER_TOXICITY_WITHDRAWAL_DAYS=28` (74); `applyCopperPoisoning` (641) | source-verified |
| Night caller | treated herd withdrawal and disease fed into `advanceHerdDisease`/`advanceHerdForTick` | source-verified |
| Persisted state/invariants | `herd.treatments`, disease, withdrawal ticks under `assertLivestock` | source-verified |
| Observation | `withdrawal:` alert in `domainObservationAlerts` (observe-alerts.ts:1231) | source-verified |
| Ledger/NAV/scoring | vet fee posts `veterinary`/`cash`; head loss reaches NAV | source-verified |

## Positive path

Dosing sheep with `sheep-mineral` is clean; dosing from the cattle bag commits poisoning, a vet bill, a 28-day withdrawal and possible deaths/infection.

## Negative/guard path

Non-sheep or non-`mineral-mix` products return the clean assessment; insufficient cash blocks the lot purchase.

## Findings

- **CN-F (Low):** no read-only copper-risk tool; `assessCopperPoisoning` is reachable only through a committing dose. Fix: export a validation-only `assess_copper_risk` action from `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` that returns the assessment without mutating state. Constants remain provisional per `lat.md/livestock-systems.md#Nutrition and growth`.

Source label: source-verified throughout. No runtime probe was run.
