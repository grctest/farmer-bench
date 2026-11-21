# Findings and fixes — bin-and-silo steward farmer (v3, fresh)

Severity-ranked, derived from current source and seed-1 dispatcher probes. Status legend: `NEW` (first found here, open), `still-open` (known cross-persona gap needing external data/product decision), `FIXED` (verified working now).

## Ranked findings

| ID | Severity | Status | Stage | Finding |
|---|---|---|---|---|
| BS-01 | High | still-open | 2,7 | Bin prep/bait spoilage multiplier gated to `realism_v1`; inert on default standard seed-1. |
| BS-02 | High | NEW | 4 | No `aerate` action; EMC/aeration helpers have no live caller — core move impossible. |
| BS-08 | High | still-open | 7 | No profitable fixed-seed year; no storage persona/driver/score band. |
| BS-03 | Medium | NEW | 1 | Bin prep state and per-structure fill not exposed by any read tool or observation. |
| BS-04 | Medium | NEW | 3,6 | `binMixingSpoilageShare` / `binGradeAfterMixing` dead; live mixing is a gate + dockage. |
| BS-05 | Medium | NEW | 6 | Grain stored-grade does not age; only root lots regrade; mycotoxin can force `sample`. |
| BS-06 | Medium | NEW | 5 | Failed-bin/silo shrink path wired but dormant in opening and immaterial. |
| BS-07 | Medium | NEW | 3,4 | Wet-holding clocks only start at `store_grain`; 1,000 bu starter bin cannot hold a 40-acre lot. |
| BS-09 | Low | NEW | 4,5 | No enabling tool / advance warning for wet-limit, silo-heating, mycotoxin risk. |
| F-01..F-06 | — | FIXED | 1-6 | Prep mutation, holding clocks/notices, night shrink, intake gates, grade settlement, infra tools — all verified working. |

## BS-01 — High (still-open): bin prep is inert on the default run

- **Where:** `src/farmbench/engine/market-system.ts:196-219` — `prepGated = (runConfig?.rulesetId ?? 'standard') === 'realism_v1'`; `prepMultiplier = (prepGated ? binPrepSpoilageMultiplier(...) : 1) * failedStorageSpoilageFactor(...)`. `poorPrep` branch at `:229-232` is also behind `prepGated`. Multiplier source: `src/farmbench/engine/storage-logistics.ts:13-75` (`BIN_PREP_MULTIPLIER_PREPPED=0.6`, `BAITED=0.45`).
- **Probe:** standard, baited-prepped 5,000 bu lot vs unprepped 5,000 bu lot → both 5,000→4,985 over 3 nights; `realism_v1` → prepped 5,000→4,994 vs unprepped 5,000→4,985.
- **Why it matters:** the persona's entire edge (conditioning) changes nothing on the default seed-1 ruleset.
- **Fix:** apply `binPrepSpoilageMultiplier` on all rulesets in `market-system.ts:217-219`; gate via explicit run config rather than silently by ruleset to preserve standard golden hashes; document the effect in `lat.md/crop-operations#Hauling and storage`.

## BS-02 — High (NEW, open): no aeration tool

- **Where:** `src/farmbench/tools/registry/storage.ts:779-786` (`allowedActions` omits `aerate`); dead helpers `aerationEquilibriumMoisturePct` (`src/farmbench/engine/drying.ts:368-383`), `aeratedMoisturePct` (`:386-405`), `resolveAerationHumidity` (`src/farmbench/engine/harvest-moisture.ts:176`) — only public re-exports in `src/farmbench/public/engine.ts` / `engine-markets.ts`.
- **Probe:** `manage_storage {action:'aerate'}` → `VALIDATION_ERROR`, `allowed:[estimate, prep_bin, enter_bin, dry, dry_batch, move]`.
- **Fix:** add `aerate` to `manage_storage` and the fallback schema: read forecast RH, compute EMC via `aerationEquilibriumMoisturePct`, move `lot.moisturePct` with `aeratedMoisturePct`, post fan energy.

## BS-08 — High (still-open): no profitable fixed-seed year

- **Where:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents:-5,634,594`; `lat.md/agent-readiness#Final remediation pass` leaves profitability floors/calibration open; `src/farmbench/runner/scripted.ts` plants only corn/soybean.
- **Fix:** external economic calibration + profitability floor; add a seed-1 storage driver and an assertive conditioned-vs-neglected NAV regression.

## BS-03 — Medium (NEW, open): prep state / fill not observable

- **Where:** `src/farmbench/engine/observe.ts:440-588` (`Observation` has no storage slice); `src/farmbench/tools/registry/observe.ts` tool list has no storage/structure read; `src/farmbench/tools/registry/infrastructure.ts:150-162` reads only infrastructure assets; `get_farm` absent (probe `UNKNOWN_TOOL`). Prep fields written at `src/farmbench/tools/registry/storage.ts:341-352`, read only at `src/farmbench/engine/storage-logistics.ts:38-75`.
- **Fix:** add `get_storage_status` tool and a `storage` slice to `Observation` exposing prep/fill/holding fields.

## BS-04 — Medium (NEW, open): dead mixing helpers

- **Where:** `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts:460-466`) and `binGradeAfterMixing` (`src/farmbench/engine/elevator.ts:663-680`) have no live callers. Live paths: hard gate `binMixingDecision` (`storage.ts:1176-1201`, probe `BIN_MOISTURE_SPREAD spreadPct:13`) and settlement dockage `binMixingDockageCents` (`src/farmbench/engine/elevator.ts:293-310`, called at `src/farmbench/tools/registry/logistics.ts:717-743`).
- **Fix:** wire the helpers into the Night shrink and settlement grade, or scope `lat.md/crop-operations#Hauling and storage` to the actual gate+dockage behavior.

## BS-05 — Medium (NEW, open): grain stored-grade does not age

- **Where:** `src/farmbench/engine/crop-quality.ts:409-452` regrades only `isRootWeightLot` (`:439-446`); grain Night shrink has no grade change (`src/farmbench/engine/market-system.ts:206-283`); grade affects cash via `src/farmbench/engine/market-sale-paths.ts:104-172`; dynamic `sample` downgrade via mycotoxin (`src/farmbench/tools/registry/logistics.ts:663-669`, `markets.ts:430-438`). `gradeOnlyDiscountCents` computed but not cashed (`logistics.ts:793-800,813-835`), ticket sets `gradeDiscountCents:0` (`:866`).
- **Fix:** add a grain grade-aging ladder (or scope docs), wire `binGradeAfterMixing`, and reconcile the settlement ticket with cash.

## BS-06 — Medium (NEW, open): failed-bin path dormant and immaterial

- **Where:** `src/farmbench/engine/scenario.ts:440-449` (no infra seeded); `FAILED_BIN_SPOILAGE_STEP=0.25` (`src/farmbench/engine/infrastructure-assets.ts:280`), `failedStorageSpoilageFactor` (`:283-288`), live at `src/farmbench/engine/market-system.ts:217-219`; failure rolls `advanceInfrastructureNight` (`infrastructure-assets.ts:417-497`, called `src/farmbench/engine/automation.ts:66`); tools `src/farmbench/tools/registry/infrastructure.ts:17-164`; stale tool description at `:25-26`.
- **Probe:** injected failed grain_bin emitted `INFRASTRUCTURE_FAILED` notices and `get_infrastructure_status` returned it; 500 bu lot still shrank 1 bu/night (factor rounds away).
- **Fix:** seed bin/silo infra in opening; increase the step or apply to wet-bin loss; fix tool description and add `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset` enabling tool.

## BS-07 — Medium (NEW, open): clocks only start at store_grain; bin too small

- **Where:** `src/farmbench/tools/registry/storage.ts:1202-1252` (clock set only in `store_grain`); harvest lots lack the fields (`src/farmbench/engine/crop-completion.ts:962-989`); opening bin 1,000 bu (`src/farmbench/engine/scenario.ts:48-55`) vs 40 acres (`:364-367`); `UNSAFE_STORAGE` at `storage.ts:1152-1165`.
- **Fix:** stamp wet-holding fields at harvest; provide a bin-capacity path or larger opening bin.

## BS-09 — Low (NEW, open): no enabling tool / early warning

- **Where:** `noticeEnablingTool` (`src/farmbench/engine/observe.ts:1953-1966`) omits `WET_HOLDING_LIMIT`/`SILO_HEATING`/`INFRASTRUCTURE_FAILED`; notices at `src/farmbench/engine/market-system.ts:172-181,258-265` and `infrastructure-assets.ts:483-496`.
- **Fix:** add mappings to `manage_storage` (`dry_batch`/`aerate`) and `repair_infrastructure_asset`; surface `mycotoxinRiskIndex` in `get_inventory`.

## Verified working now (F-01..F-06, no fix required)

- **F-01:** `manage_storage prep_bin` registered, charged 2,500¢/2 h, stamps prep state; fallback schema exposes `baited`/`structureId` (`storage.ts:241-382`; probe).
- **F-02:** `advanceWetHoldingClocks` live; clocks 0→24→48→72 h; `WET_HOLDING_LIMIT` + `SILO_HEATING` notices (`storage-logistics.ts:128-178`, `market-system.ts:161-182,250-266`; probe).
- **F-03:** nightly shrink reduces quantity/value and posts a balanced `storage`/`inventory` entry (`market-system.ts:206-314`; probe 500→497 bu).
- **F-04:** capacity (`storageCapacityAvailable`) and 2-point mixing gate enforced with coded refusals (`storage.ts:1079-1086,1152-1201,1176-1201`; probe `UNSAFE_STORAGE`, `BIN_MOISTURE_SPREAD`).
- **F-05:** mycotoxin/grade/mixing dockage and moisture rejection settle to cash (`logistics.ts:663-669,717-743,798-872`, `markets.ts:354-377,430-438`).
- **F-06:** infrastructure register/inspect/repair/status tools reachable; failed assets surfaced (`infrastructure.ts:17-164`; probe).

## Status of related cross-persona items

The post-v2 fixes recorded in `lat.md/agent-readiness#Post-v2 remediation pass` and `#Final remediation pass` that touch this persona's plumbing (fallback schemas expose handler args, owner-only night domains, notice-id dedup, settled-value sale pricing, safe-integer stored shrink, grain-sale wiring) were confirmed current by source and probe. The only cross-persona gaps that still bind this scenario are the three explicitly deferred items: profitability floors/fixed-cost-yield calibration (BS-08), perennial years-to-bearing (out of scope), and fish price/catalog data (out of scope).
