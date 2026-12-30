# Consequence audit — peach orchard block

Audit of `prompts/consequences/crops/20-peach-orchard.md`, re-derived source-first on 2026-12-28 from the current `src/` and `lat.md/` tree. No runtime probe was authorized or run.

## Overall verdict

**Partially functional** — source-verified.

- **Technical support: functional.** Every public peach operation exists on the registered tool surface and has a real engine mutation: `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_status`, `get_perennial_profiles`. Establishment, care stamps, crop load, harvest lot, grade refusal, lien guard, removal salvage and NAV structure are all source-verified with live callers.
- **Economic result: partially implemented, not runtime-verified.** The care-price chain exists (22,000¢/acre prune, 30,000¢/acre thin, 1,500,000¢/acre establishment, 15,000 lb/acre at 50¢/lb), but four consequence seams are missing or inert: (a) skipped thinning is unpenalised because the block starts at the 60 % target load and only overload is priced; (b) `recordBlockSkippedYear` has no live caller, so a skipped bearing year leaves no marker/penalty until a later harvest backfills it; (c) a refused `sample` fruit lot keeps its full 0.65-factor book value in inventory NAV; (d) advisory `record_block_yield` shares the 4-slot history and can evict real harvest records. Runtime success of any chain is explicitly unverified.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` for arithmetic stability) |
| Ruleset | `standard` (prompt default; repo manifests also support `realism_v1` for weather seams) |
| Opening scenario | `baseline` |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days default; multi-year / bearing / biennial claims use 730–1095 days (see horizon caveat below) |

Evidence classes used in this report: **source-verified** (read from current source), **committed-artifact** (catalogue/data/manifest), **historical** (prior `prompt_results/`). **None** of the claims here are **runtime-probed**; runtime behaviour was not re-probed and must not be assumed to pass. No tests, lint, typecheck, `lat check`, full checks or providers were run.

## Profile facts verified (`PERENNIAL_PROFILES.peach`, `src/farmbench/engine/perennial-blocks.ts:145`)

| Fact | Verified value | Symbol |
|---|---|---|
| Label | `Peach orchard` | `PERENNIAL_PROFILES.peach` |
| Chill hours | 800 (disclosed only; no obligation, F8) | `PERENNIAL_PROFILES.peach.chillHours` |
| Dormancy window | days 350–60 (wrap) | `dormantStartDay` / `dormantEndDay` |
| Thinning window | days 90–150 | `thinStartDay` / `thinEndDay` |
| Bearing age | 3 years | `bearingAgeYears` |
| Biennial strength | 0.12 | `biennialStrength` |
| Target crop load | 60 % | `targetCropLoadPct` |
| Establishment | 1,500,000¢/acre | `establishmentCostCentsPerAcre` |
| Prune / thin | 22,000¢ / 30,000¢ per acre | `pruneCostCentsPerAcre` / `thinCostCentsPerAcre` |
| Bearing yield / price | 15,000 lb/acre at 50¢/lb | `yieldLbPerAcreAtBearing` / `priceCentsPerLb` |
| Structure id | `PERENNIAL-<fieldId>` | `blockStructureId` |
| Fruit lot id | `FRUIT-<fieldId>-<cropYear>` | `harvestBlock` (`lotId`) |
| Catalog identity | absent from `CROP_IDS` | `src/farmbench/catalog/schemas.ts:44` |
| Frost hardiness | −2 °C (provisional, spring bloom only; −15 °C dormant) | `FROST_CROP_HARDINESS_C.peach` / `frostHardinessForRunDay` |
| Host group | `orchard_replant` | `ROTATION_PATHOGEN_HOST_GROUPS.peach` |

## Per-entity coverage matrix (all rows carry every required verdict)

| Entity / current id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| Profile `peach` | No mutation (code profile) | Bearing-age gate blocks harvest for 3 years | Profile drives every block factor, cost and grade | Static constant; `isPerennialCropId` reject annual path | `get_perennial_profiles` discloses windows, cost, `noMonetizationPath`, `inHorizonSaleOutlet: null` | n/a | Yield/price bands published; absent from `CROP_IDS` so `plant_field` rejects `peach` (`UNKNOWN_CROP`) | n/a | **Functional** |
| Block `PERENNIAL-<fieldId>` | Establishment debits `equipment` / credits `cash`; structure created at condition 100 | Monthly (day%30) 0.5 condition wear lowers resale | Structure enters `structures` NAV bucket; structure id `PERENNIAL-<fieldId>`; replant disease via `fieldHistory` | Block persists across year boundary; `lastPerennialHarvestYearIndex` / `lastPerennialRemovalYearIndex` on field | `perennialBlockView`, `get_field_status`, `get_perennial_status` | `remove_perennial_block` cashes resale basis; `prune` clears frost | Salvage = `structure.resaleValueCents` only (no undepreciated refund) | Ledger posts once; duplicate establish blocked; same-year re-establish blocked | **Functional** |
| Care work `peach` | Prune/thin succeed only in window; charge labor debit / cash credit; owner hours 2+2 | Unpruned bearing year ×0.85; overload `×(1−min(0.25,(load−60)×0.005))`; **skipped thin unpenalised** (F1) | Owner-hour cap (12/day) shared via `wellbeing.workedHoursToday` | `lastPruneSeasonStartYear` survives wrap; `lastThinYearIndex` rolls per year | `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` alerts; `expectedWindow`; **stale `nextOpenDay` while open** (F6) | Re-prune next season; frost injury cleared by prune; once-per-season/once-per-year guards | Prune/thin are pure costs, no value minted | Rejected out-of-window/duplicate with `PRECONDITION_FAILED`; no ledger move | **Partial** |
| Harvest `peach` | `NOT_BEARING` until age 3; `FROST_BEFORE_COMPLETION` gate; creates `FRUIT-<fieldId>-<year>` and yield record | Grade from clamped factor; biennial ×0.88 only when last > mean over non-advisory history | Lot enters inventory; grade/value feeds NAV and sale refusal | `yieldHistory` ≤ 4 entries; `backfillSkippedYears`; **no live skip marker until next harvest** (F2) | `perennial:harvest:<fieldId>` from day > 150; alert carries enabling tool | No re-harvest; no penalty for leaving a bearing year unharvested | Grade thresholds ≥0.85 US No.1, ≥0.7 US No.2, else `sample` (refused, disposal) | Duplicate harvest guarded by field + history + lot id; one lot | **Partial** |
| Fruit lot `FRUIT-<fieldId>-<year>` | Created with book value (grade factor 1 / 0.85 / 0.65); instant-sale basis stamped | No cold-chain/holding decay (F9); **refused `sample` lot keeps full book value in NAV** (F3) | Inventory NAV; lien collateral via `lienSaleGuard`; donation/processing disposal | Survives ticks unchanged; `sellPerennialFruitLot` consumes lot once | `get_inventory` lot; no buyer standing seam | `sell_perennial_fruit` cash; `disposePerennialFruitLot` costs 2,500¢ | `sample` refused with `QUALITY_REFUSED`; relabel refused `INSTANT_SALE_ONLY`; lien `SALE_REQUIRES_LIEN_RELEASE` | One cash posting; duplicate sale `NO_SUCH_LOT`; disposal posts losses 2,500¢ once | **Partial** |

## Coverage caveats

1. **No runtime probe.** The prompt's optional fixed-seed public-dispatcher probe was not authorized in this turn. Every behavioural statement is source-derived. Runtime success is therefore not claimed.
2. **730-day horizon is still short for peach bearing.** `age = clock.yearIndex − establishedYearIndex + 1` with `bearingAgeYears: 3` means the earliest bearing harvest for a block established on day 1 of year 0 is day 731 (`yearIndex 2`). A 365-day run ends at age 1; a 730-day run ends at age 2 (`yearIndex 1`). Bearing, biennial and in-year harvest chains require a third crop year (≥ 731 days) or an earlier-established block; only removal/salvage and care-chain claims fit in 730 days.
3. **No fallback to annual crop identity.** `peach` is in `PERENNIAL_PROFILES` and absent from `CROP_IDS`. `plant_field` with `crop: "peach"` reaches `UNKNOWN_CROP`; a block field also returns `BLOCK_FIELD_OCCUPIED` before that.
4. **Scope.** Only the peach block and its multi-year state were audited. Labour, bins, buyers, land and neighbour systems are treated as coupling paths only.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
