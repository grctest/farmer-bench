# Consequence audit — fish pond

Bounded non-catalog enterprise: `fish`, pond ids `POND-<yearIndex>-<n>`, lot ids `FISH-<pondId>-<year>-<day>`, implemented in `src/farmbench/engine/animal-enterprises.ts`. Re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** (source trace only; runtime behaviour was **not** re-probed).

- **Technical support: partially functional.** Build → stock → care/ration → Night growth/mortality → oxygen/disease → harvest work order → harvest → sale is wired through the public registry (`src/farmbench/tools/registry/crop-animal-expansion.ts`) and the Night system (`src/farmbench/engine/systems.ts#createAquacultureSystem`). Dissolved oxygen (`pondOxygenPct`, `POND_OXYGEN_ALERT_PCT`), disease pressure (`pondDiseasePressure`, `POND_DISEASE_ALERT_PCT`), paid aeration/treatment/repair, structure wear, the lien guard (`fishLienSaleGuard`) and the fish grade multipliers are implemented with live callers. 25 findings remain open (2 High, 12 Medium, 11 Low — see [findings-and-fixes.md](findings-and-fixes.md)). The main blocking seams are: a stocked pond can be retired through `sell_structure` with no harvest or disposal (F-01); and nightly structure wear destroys 100% of pond capital within 50 nights of a 120-night grow-out, with a full-capital repair price, overturning the published positive-margin claim (F-02).
- **Economic result: source-derived, not runtime-confirmed.** The published constants produce a thin positive operating margin per fingerling but a strongly negative *NAV* result once structure wear is priced (arithmetic in [causal-chain-matrix.md](causal-chain-matrix.md)). No fixed-seed dispatcher probe was authorised or executed, so no claim is labelled `runtime-probed`.

## Run identity

| Field | Value | Note |
|---|---|---|
| Seed | `1` (repeats 2, 3) | not executed; no runtime probe |
| Ruleset | `standard` (prompt default) | source-verified override: `src/farmbench/engine/run-config.ts#resolveRunConfig` fixes `rulesetId: 'realism_v1'` |
| Opening scenario | canonical `src/farmbench/engine/scenario.ts#buildStartingState` | starts on a leased parcel; a pond needs an owned parcel (`buildFishPond` refuses `tenure !== 'owned'`) |
| Observability / livestock detail | `full` / `herd` (prompt default) | source-verified override: `resolveRunConfig` fixes `livestock.detail: 'individual'`; fish mechanics do not read livestock detail |
| Perturbation | `baseline` | |
| Difficulty | `standard` | |
| Stance | `pragmatist` | |
| Horizon | 365 days | 730-day year-boundary check and `realism_v1` drought/weather seam used where specified |

## Evidence classes

- `source-verified` — read directly from current `src/` and referenced `lat.md/` docs.
- `committed-artifact` — repository files/registries (tool registry, API manifest, provisional register, calibration band) as committed.
- `runtime-probed` — **none**. No probe was authorised; no test, lint, typecheck, `lat check` or provider run was executed.
- `historical` — prior `prompt_results/` report (superseded; see [findings-and-fixes.md](findings-and-fixes.md)).

## Identity and scope caveats

- `fish` is **not** an animal id. `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` lists nine animal ids and excludes `fish`; `ClosedAnimalIdSchema` exists specifically to reject out-of-catalog ids such as `fish`; `parseAnimalCatalog` validates through that closed schema. `fish` is only an inventory `productId` and a work-order `effectData.cropId` (`harvest_crop`).
- Pond ids come from `buildFishPond` (`POND-<yearIndex>-<n>` passed through `uniqueNoticeId` against existing structures and ponds) and lot ids from `harvestFishPond` (`FISH-<pondId>-<year>-<day>`). No caller supplies an id.
- `FISH_GRADE_MULTIPLIER` (`A 1.1`, `B 1`, `C 0.85`) is a separate fish table. General `GRADE_MULTIPLIERS` / `GRADE_DISCOUNTS` in `market-sale-paths.ts` / `grade-discounts.ts` are **not** the fish grade authority; `sellFish` passes `grade: 'US No. 1'` (neutral 0 haircut) into `settledLotPriceCents` and applies the fish multiplier before that call.
- `buyerChannelGate` (`apiary-quality.ts`) is honey-only and is deliberately **not** used by fish. The implemented fish buyer guard is `fishLienSaleGuard` (`lender.ts`), used by `sellFish` and `sell_fish`.
- The audit is bounded to ponds, their water/feed/growth/mortality seam and strictly coupled field, work-order, inventory and sale paths. It is not a general crop/finance/weather audit.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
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

## Coverage caveats

- Runtime paths were not executed. "Reachable" means the symbol has a live registered tool dispatcher and/or Night-system caller in current source, not that a seeded run was observed.
- Weather-driven drought curtailing (`pondDroughtSeverity`, `pondWaterSupplyL`) is source-verified; no seed `1/2/3` execution occurred, so no concrete day/percent outcome is claimed.
- `prior/` and `probes/` were left untouched (neither existed before this run).
