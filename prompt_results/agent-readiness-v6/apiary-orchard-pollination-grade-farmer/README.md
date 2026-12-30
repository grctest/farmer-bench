# Prompt 106 — The apiary-to-orchard pollination-grade farmer

Audit of `prompts/scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md` against the current `src/farmbench` tree and `lat.md/` design docs. Re-derived from source on 2026-12-28.

## Fixed audit context (persona)

| Input | Recorded value |
|---|---|
| Seed | `apiary-orchard-audit-106` (fixed; not a shipped seed-1 claim) |
| Ruleset | `realism_v1` (the only published `RulesetId`) |
| Opening scenario | Default `createRun` opening via `buildStartingState`: $100,000 (`10_000_000`c) cash, no apiary colonies, no perennial block |
| Horizon | 365 days / 1460 ticks / `yearIndex` 0 (the scored one-year horizon) |
| Strategy walk | Establish an apple block, establish colonies, publish/accept a pollination contract on the block field, record bloom overlap, test a bloom spray, harvest/settle the fruit lot and apiary fee, check NAV |
| Runtime probe | Not performed (no operator authorization for a fixed-seed public-dispatcher probe) |

## Overall verdict

**Blocked for the narrow strategy; the annual-crop contract seams are functional but the perennial orchard seam does not exist.**

- Technical support: **partial**. The resolved items in the re-audit note were re-verified as live (`bees.ts#rentedHivesForField`, `apiary-gates.ts#contractBloomSpray`, and `scoring.ts#computeNav` as the single graded-lot/NAV authority). However, a dedicated perennial block cannot receive a pollination offer, its quality/harvest never consume `rentedHivesForField` / `pollinationFactor` / `harvestBeeHazardFactor`, and the pollination table omits grape, peach, cherry and strawberry. The core loop defined by the prompt is therefore unreachable end to end.
- Economic viability: **negative / impossible inside 365 days** for apple, grape, peach and cherry by arithmetic: bearing ages are 4, 3, 3 and 5 years against a 1-year scored horizon. Strawberry is the only in-horizon bearing profile and is tagged provisional; it still has no pollination path.

## Bearing status of the orchard block (source-derived)

From `PERENNIAL_PROFILES` and `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1`:

| Crop | bearingAgeYears | Earliest bearing crop year | yearsToBearing at establishment (`age = 1`) | bearsWithinHorizon | Payback years (establishment / bearing-year gross) | Verdict |
|---|---:|---:|---:|---|---:|---|
| apple | 4 | 3 | 3 | false | 2 | cannot bear in 365 days |
| grape | 3 | 2 | 2 | false | 4 | cannot bear in 365 days |
| peach | 3 | 2 | 2 | false | 2 | cannot bear in 365 days |
| cherry | 5 | 4 | 4 | false | 3 | cannot bear in 365 days |
| strawberry | 1 (provisional) | 0 | 0 | true | 1 | only in-horizon profile; provisional; no pollination path |

`harvestBlock` rejects any block whose `age = clock.yearIndex - establishedYearIndex + 1` is below `bearingAgeYears` with `NOT_BEARING`. In `yearIndex` 0 a block established in that year is always age 1, so the four standard orchard profiles cannot produce a fruit lot at all in the scored horizon.

## Stage verdicts

| Stage | Verdict | Core reason |
|---|---|---|
| 1. Contract | **Partial — not functional for perennial orchard blocks** | Offers exist for `cropStand` fields only; a block field has no stand and cannot be planted, so no bloom window / `requiredHives` offer is ever published for it |
| 2. Placement | **Partial — annual-crop only** | `rentedHivesForField` is live on annual flowering/harvest paths; `harvestBlock` and `perennialBlockFactor` never call it |
| 3. Bloom overlap | **Partial — annual-crop only** | `pollinationSensitivity`/`pollinationFactor` work for stands; no block caller; the pollination table lacks grape/peach/cherry/strawberry |
| 4. Spray breach | **Partial** | `contractBloomSpray` is live; the 25% fee dock can still be skipped because `bloomSpray` is gated on settlement-day flowering (F106-07), the fruit grade is never docked (F106-02), and standing/health only come from the separate probabilistic drift roll (F106-08) |
| 5. Settlement | **Mechanically sound where reachable** | Block harvest/sale posts once and `computeNav` values both enterprises without double credit; the stage is unreachable for the target strategy because the block cannot bear and pollination never reaches its grade |

## Findings

| ID | Severity | Status | Summary |
|---|---|---|---|
| F106-01 | Medium | **confirmed open** | apple/grape/peach/cherry cannot bear inside the 365-day horizon (3–5 year bearing age; strawberry provisional) |
| F106-02 | Medium | **confirmed open** | bloom-spray breach never docks fruit grade (`harvestBeeHazardFactor` only lowers value; `harvestBlock` has no spray term) |
| F106-03 | Critical | new | pollination contract offers can never target a perennial orchard block (no `cropStand`; block fields refuse planting) |
| F106-04 | Critical | new | perennial block harvest/quality never consumes pollination, hive placement, or bee-hazard evidence |
| F106-05 | Medium | new | `CROP_POLLINATION` omits grape, peach, cherry and strawberry, so their `pollinationSensitivity` is 0 |
| F106-06 | Low | new | `rentedHivesForField` omits the `HIVE_POPULATION_REFERENCE` population share that `effectiveHives` applies |
| F106-07 | High | new | bloom-spray fee dock is gated on settlement-day flowering, which is normally `grain_fill`, so the 25% dock is skipped |
| F106-08 | Medium | new | contract settlement discards the standing hit; colony health/standing only come from the separate daily drift roll |

## Report contents

- [verification.md](verification.md) — method, source-anchor verification, caller and arithmetic checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [stage-1-contract.md](stage-1-contract.md)
- [stage-2-placement.md](stage-2-placement.md)
- [stage-3-bloom-overlap.md](stage-3-bloom-overlap.md)
- [stage-4-spray-breach.md](stage-4-spray-breach.md)
- [stage-5-settlement.md](stage-5-settlement.md)

## Method and evidence classes

- Evidence classes used: **source-verified** for every claim in this report; **source-derived arithmetic** for the bearing/payback impossibility; no **runtime-probed** claims. **Committed-artifact** and **historical** evidence were not used to establish current status.
- Resolved items from the re-audit note (`rentedHivesForField`, `contractBloomSpray`, graded-lot NAV via `computeNav`) were re-checked in current source and are **not** re-reported as open.
- Docs consulted: all non-test Markdown directly under `lat.md/` (focus on `crops.md#Orchard and perennial husbandry`, `enterprise-economics.md#Apiary quality`, `weather.md#Daily weather`, `validity-evidence.md#Coverage and methodology`, `scoring.md`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

