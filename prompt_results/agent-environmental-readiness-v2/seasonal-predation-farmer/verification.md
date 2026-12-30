# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, with fixed-seed runtime probes.

## Evidence classes

| Class | Use |
|---|---|
| `source-verified` | File/symbol presence, export status, code-path reads, lat.md anchors |
| `runtime-probed` | Fixed-seed `bun` probes against `createRun` / dispatcher tool registry (no model provider) |
| `not-probed` | Full 365-day all-system NAV comparison (tick cost ~1.6 s each; see [07-profit.md](07-profit.md)) |

## Source symbol anchors

All present in the cited file; export flag notes whether the symbol is public.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/engine/predation.ts#PREDATOR_PROFILES` | yes | yes | yes | 1 file |
| `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS` | yes | yes | yes | 1 file |
| `src/farmbench/engine/predation.ts#predationRisk` | yes | yes | yes | 5 files |
| `src/farmbench/engine/predation.ts#predationRiskBand` | yes | yes | yes | 4 files |
| `src/farmbench/engine/predation.ts#predationRiskView` | yes | yes | yes | 3 files |
| `src/farmbench/engine/predation.ts#predationProtectionEffect` | yes | yes | yes | 1 file |
| `src/farmbench/engine/predation.ts#predationRecoveryPath` | yes | yes | yes | 1 file |
| `src/farmbench/engine/predation.ts#registerPredation` | yes | yes | yes | 2 files |
| `src/farmbench/engine/predation.ts#installPredatorControl` | yes | yes | yes | 2 files |
| `src/farmbench/engine/predation.ts#chooseDisposalMethod` | yes | yes | yes | 2 files |
| `src/farmbench/engine/predation.ts#checkBarnHygiene` | yes | yes | yes | 2 files |
| `src/farmbench/engine/predation.ts#advancePredationNight` | yes | yes | yes | 2 files |
| `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` | yes | yes | yes | 2 files |
| `src/farmbench/engine/predation.ts#predationAlerts` | yes | yes | yes | 3 files |
| `src/farmbench/engine/predation.ts#deadStockDisposalGate` | yes | yes | yes | 1 file |
| `src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS` | yes | yes | yes | 1 file |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | 2 files |
| `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid` | yes | yes | yes | 2 files |
| `src/farmbench/engine/livestock-tick-helpers.ts#diseasePenalties` | yes | yes | yes | 2 files |
| `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` | yes | yes | yes | 3 files |
| `src/farmbench/engine/livestock.ts#createLivestockSystem` | yes | yes | yes | 2 files |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | yes | 2 files |
| `src/farmbench/engine/events.ts#isEventActive` | yes | yes | yes | 14 files |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 10 files |
| `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` | yes | yes | yes | 3 files |
| `src/farmbench/engine/housing.ts#herdHousingSeams` | yes | yes | yes | 5 files |
| `src/farmbench/tools/registry/predation.ts#predationToolEntries` | yes | yes | yes | 2 files |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 7 files |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | yes | internal | 1 file |
| `src/farmbench/engine/events.ts#stagedEventNotices` | yes | yes | internal | 1 file |
| `src/farmbench/engine/observe-views.ts#projectHerdBlocks` | yes | yes | internal | 1 file |
| `src/farmbench/tools/registry/housing.ts#invokeMoveHerd` | yes | yes | internal | 1 file |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#herdLens` | yes | yes | internal | 1 file |
| `src/farmbench/engine/scenario.ts#LIVESTOCK` | yes | yes | internal | 1 file |

## Source files cited

`src/farmbench/engine/predation.ts`, `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-tick-helpers.ts`, `src/farmbench/engine/livestock-disease.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/housing.ts`, `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/tools/registry/predation.ts`, `src/farmbench/tools/registry/housing.ts`, `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `src/farmbench/catalog/data/animals/animals.json`, `src/farmbench/catalog/data/events/events.json`.

## lat.md references

| Reference | Resolved | Heading anchor used |
|---|---|---|
| `lat.md/livestock.md` | yes | `#Herds` |
| `lat.md/livestock-systems.md` | yes | `#Predation and barn hygiene`, `#Disease and health` |
| `lat.md/community-welfare.md` | yes | `#Housing and pasture` |
| `lat.md/events-markets.md` | yes | `#Events` |
| `lat.md/tool-domains.md` | yes | `#Schema fallbacks` |
| `lat.md/tool-catalog.md` | yes | `#Herds and apiary` |
| `lat.md/simulation.md` | yes | `#Phase clock`, `#Tick ordering`, `#Determinism` |
| `lat.md/environmental-systems.md` | yes | `#Predation and wildlife environment reads` |

## Runtime probes (fixed seed 1, Bun)

Probe scripts lived in `/tmp` (`probe1.ts` … `probe10.ts`) and were not added to the repo. All used `createRun({ seed: '1' })` and the dispatcher/tool registry; no model provider was called.

| Probe | Setup | Result |
|---|---|---|
| P1 orientation | fresh run, `manage_predation risk` → register → risk | before register: `risk: []`, observation herd has no predation keys; after: band `low`, protection 0, daysToPeak 179, events 0 |
| P2 season + year | seed 1, 365-day isolated `advancePredationNight`, unguarded vs guarded | peak 2.5% day 177 (feral_dog), min 0.3% day 338; bands 160 low / 174 med / 31 high; range and confined risk both 1.403% day 90; unguarded 6 kills / 7 injuries, guarded 1 kill / 1 injury at 75,400c spend |
| P4 housing + hygiene | `create_housing predatorProofed:true` → `move_herd`; `applyFoxRaid`; 24 nights + hygiene | herd has no `predatorProofed` after move; fox raid range 60→58, confined 60, proofed 60; bedding 90→40, pests 4→8, mult 1.04→1.247, alerts fire; hygiene −1,200c → bedding 95, pests 2, mult 1.02, alerts clear |
| P5b night pass | evening day 90 → `advance_one_day` | clock morning day 91; bedding 90→88.5 (Night pass ran) |
| P6 phase/day divergence | compare morning-read risk to night-authority risk across 365 days | 76/365 band mismatches; e.g. day 60 read `fox 1.17% medium` vs night `feral_dog 0.9% low` |
| P7 event cap / daysToPeak | 3-year isolated loop; `predationRiskView` at day 300 | year 0: 13 events / 6 kills; year 1: 24 / 11; year 2: no new events (head frozen 49); daysToPeak −120 |
| P8 tool paths | `hygiene` pre-register, `register`, `hygiene`, `trap` with/without permit, `electric_fence`, `dispose`, `status` | `NOT_FOUND` pre-register; all registered paths `OK`; `PERMIT_REQUIRED` without `permit:true`; dispose with no carcass costs 0 |
| P9 guide/status | `get_herd_status`, `get_livestock_guide` | status includes `predationRiskBand`; guide has no predation entry |
| P10 contradictory bands | day 177 session, observation + status + risk tool | observation `high`, risk tool `high` 2.5%, `get_herd_status` `low` |

## Summary

- Anchors checked: 33; missing: 0; internal-only noted: 6.
- lat.md references unresolved: 0.
- Findings recorded: 12 (2 High, 6 Medium, 4 Low).
- Full all-system 365-day NAV lane: `not-probed`.

## Implementation verification (2026-12-30)

Targeted checks ran after the fixes; no full suite, golden update, or repo-wide type/catalog gate was run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/seasonal-predation-readiness.test.ts` | **13 pass / 0 fail** (F1 housing + proofing, F2 year economics, F3 shared band, F4 phase/day alignment, F5 loss attribution, F6 event cap, F7 discovery/guide/alerts, F8 lens, F9 daysToPeak, F10 alert aging, F11 kill scaling, F12 hygiene→disease) |
| `bun test tests/unit/engine/predation.test.ts` | **11 pass / 0 fail** |
| `bun test tests/unit/engine/enh-predation-risk-readout.test.ts` | **4 pass / 0 fail** |
| `bun test tests/unit/engine/w6-livestock-environment.test.ts` | **11 pass / 0 fail** |
| `bun test tests/unit/w2-health.test.ts tests/unit/engine/livestock-depth-e.test.ts` | **28 pass / 0 fail** |
| `runLensCounterfactual('seasonal-predation-farmer', '3', 1)` (Bun one-off) | `pass: true`, `deltaCents: 381` (guarded NAV 21,821,533c vs preyed 21,821,152c) |
| `bunx biome check` on touched files | No errors in touched code (pre-existing warnings in `observe-views.ts`/`events.ts` remain) |

Not run (per operator speed rules): full test suite, golden/reference regeneration, repo-wide type/catalog/api checks. Intentional value changes (per-head control/hygiene prices, introduction-multiplier baseline, predation-lens hash/delta) are recorded in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30).
