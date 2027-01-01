# Verification

Method record for the `67-colostrum-neonatal-farmer` audit, run 2026-12-29.

## 1. Documents read

Read directly from `lat.md/` (non-test):

- `lat.md/livestock-systems.md` — Genetics and breeding; Nutrition and growth;
  Welfare and husbandry; Disease and health; Housing and grazing.
- `lat.md/livestock.md` — Herds; Detail levels; Owner workload.
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards; Reserves and mortality.
- `lat.md/compliance-trade.md` — Food safety.
- `lat.md/finance.md` — Ledger; Night settlement; NAV parity.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/scoring.md`.
- `lat.md/lat.md` (index), `lat.md/provenance-integrity.md`, `lat.md/architecture.md`.
- Root `README.md`, `CHANGELOG.md`.

The prompt's resolved notes CN-A, CN-B, CN-C, CN-E, CN-F were treated as *leads*
and re-confirmed at their current symbols (see §4). CN-D was re-confirmed as still
open at its current handler/engine symbols (see `02-colostrum.md` and
`findings-and-fixes.md`).

## 2. Evidence classes actually used

| Class | Used? | Where |
|---|---|---|
| **source-verified** | yes, all findings and traces | every document |
| **committed-artifact** | yes, tests read as dated evidence | `tests/unit/engine/v3-livestock-fixes.test.ts`, `tests/unit/engine/enh-livestock-closure.test.ts`, `tests/unit/engine/chunk-t6-copper.test.ts` |
| **runtime-probed** | **no** | public dispatcher was not invoked |
| **historical** | only to preserve finding IDs (CN-D etc.) | `findings-and-fixes.md` |

No fixed-seed public-dispatcher probe was run: the prompt makes it optional
*only with explicit operator authorization*, which was not supplied. All runtime
behaviours below are therefore **not re-probed** and are labelled source-verified.

Two narrow, non-dispatcher checks were executed in Bun, only to read registry
metadata and pure exported helpers:

1. Registry metadata (`TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`,
   `validateToolArgs`) — confirmed one registration per tool, no duplicate names,
   and that `{herd_id, calves, litres, litresPerCalf}` validates (`ok:true`) while
   an unknown property is rejected.
2. Pure engine helpers (`colostrumStatus`, `giveColostrum`, `recordHerdBirth`,
   `assessCopperPoisoning`, `applyCopperPoisoning`) — confirmed the window boundary
   (open at ageDays 0/1/2, closed at 3), that 2 calves consume 4 L and clear the
   reserve, and that the individual-detail copper path stamps individuals but
   leaves `herd.treatments` undefined.
3. Module-import probe: importing `src/farmbench/engine/livestock-nutrition.ts`
   directly throws a TDZ `ReferenceError` (finding CN-L). The real entry points
   (`src/farmbench/index.ts`, `cli.ts`, `public-engine.ts`) import cleanly.

These are helper/registry reads, **not** dispatcher or session probes.

## 3. Anchor map (current tree)

| Symbol | Owner |
|---|---|
| `give_colostrum` registration (order 132, `phase:'*'`) | `src/farmbench/tools/registry/foundation.ts:192`, phase at `:1435` |
| `get_herd_status` registration (order 131) | `src/farmbench/tools/registry/foundation.ts:148` |
| `give_colostrum` dispatch → `manageLivestock` | `src/farmbench/tools/registry/foundation.ts:1254` |
| `manageLivestock` | `src/farmbench/tools/livestock/registry-livestock.ts:257` |
| `manageLivestockFollowups` | `src/farmbench/tools/livestock/registry-livestock-followups.ts:87` |
| `colostrumFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts:943` |
| `mineralsFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts:692` |
| `deficienciesFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts:898` |
| `copperRiskFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts:1291` |
| `weanFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts:1498` |
| `COLOSTRUM_WINDOW_DAYS` = 2 | `src/farmbench/engine/livestock-nutrition.ts:38` |
| `colostrumStatus` / `colostrumMortalityInputs` / `resetColostrumForYear` | `src/farmbench/engine/livestock-nutrition.ts:382 / 406 / 424` |
| `recordHerdBirth` / `giveColostrum` | `src/farmbench/engine/livestock-nutrition.ts:441 / 465` |
| `mineralBalancingDose` / `applyMineralTick` / `mineralStatus` | `src/farmbench/engine/livestock-nutrition.ts:316 / 163 / 215` |
| `COPPER_TOXICITY_WITHDRAWAL_DAYS` = 28 | `src/farmbench/engine/livestock-nutrition.ts:95` |
| `assessCopperPoisoning` / `applyCopperPoisoning` / `assessCopperRisk` | `src/farmbench/engine/livestock-nutrition.ts:558 / 781 / 675` |
| `applyNightlyCopperDose` | `src/farmbench/engine/livestock-nutrition.ts:926` |
| `dystociaAtCalving` | `src/farmbench/engine/livestock-husbandry.ts:628` |
| `dystociaRisk` | `src/farmbench/engine/livestock-ration.ts:597` |
| `advanceGestation` / `advanceHerdGestation` | `src/farmbench/engine/livestock-breeding.ts:66 / 241` |
| `damSideDystociaRisk` | `src/farmbench/engine/care.ts:792` |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts:731` |
| `herdSufficiency` / `settleMortality` | `src/farmbench/engine/livestock-tick-helpers.ts:255 / 386` |
| `recordTreatment` / `withdrawalTicksRemaining` | `src/farmbench/engine/livestock-health.ts:154 / 185` |
| `matchingWithdrawalActive` / `herdWithdrawalActive` | `src/farmbench/engine/food-safety.ts:97 / 59` |
| `livestockSaleGate` | `src/farmbench/engine/livestock-sale-gate.ts:494` |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts:150` |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts:1408` |
| `assertStateInvariants` / `assertLivestock` / `assertExpansionState` | `src/farmbench/engine/state/invariants.ts:256`, `invariants-livestock.ts:514`, `invariants-extra.ts:149` |

## 4. Resolved-note re-checks (current tree)

| Note | What was re-checked | Result |
|---|---|---|
| CN-A | `COLOSTRUM_WINDOW_DAYS = 2`; `resetColostrumForYear` called by `recordHerdBirth` and by the tick at `livestock-tick.ts:1621` | present |
| CN-B | `mineralStatus` state-derived (`livestock-nutrition.ts:215`), published by `herdStatus` (`foundation.ts`) and observation | present |
| CN-C | `assessCopperRisk` (`:675`), `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (`:95`), called from `mineralsFollowup` + observation | present |
| CN-E | `damSideDystociaRisk` published in `get_herd_status` and by `CALVING_RISK` alert; used by the tick via `herdWithDamSideWeight` (`livestock-tick.ts:709`) | present; **not** used by the assisted path (CN-H) |
| CN-F | `liveWeanedHead` / `weanedHeadPremiumCents` / `totalWeanedHeadPremiumCents` feed `livestockSaleGate`, `scoring.ts:896` and observation | present |
| CN-D | `colostrumFollowup` (`:943`) has no `postLedgerEntry` and consumes no inventory; `recordHerdBirth` mints the reserve | **still open** |

## 5. Re-probe recipe (for the next pass, with authorization)

```
seed=1 ruleset=realism_v1 opening=standard horizon=365 (1460 ticks)
livestockDetail in {herd, individual}
1. buy_livestock species=beef_cow_calf head=10 (or sheep head=20)
2. breed → advance to daysBred ≈ gestationDays → advance_phase to Night
3. get_herd_status (expect colostrum.windowOpen, newborns>0, reserveL=2×calves)
4. give_colostrum herd_id=<id> calves=<n> (assert fed, reserve drop; assert no ledger)
5. buy feed lot mineral-mix 10 kg → manage_livestock action=minerals →
   observe COPPER_TOXICITY for sheep, vet ledger, withdrawal
6. sell_product productId=lamb (or cull) inside the 28-day withdrawal;
   assert outlet refusal (check with individuals vs herd detail)
7. repeat on a herd detail and an individual detail run to pin CN-G
```
Record the seed/ruleset/opening/detail on any result.

## 6. Implementation pass (2026-12-30)

All checks were narrow and limited to touched files; no full-suite run, no
golden or reference regeneration, and no manifest regeneration.

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-colostrum-neonatal.test.ts` | **23 pass, 0 fail** (74 expect calls) — CN-D…CN-R regressions |
| `bun test tests/unit/engine/chunk-t6-copper.test.ts` | **9 pass, 0 fail** (102 expect calls) |
| `bun test tests/unit/entity-readiness/animals-sheep.test.ts` | **23 pass, 0 fail** |
| `bun test tests/unit/backlog-r4-engine-fields-a.test.ts` | 6 pass, 8 fail (pre-existing field-projection failures; the colostrum projection test passes) |
| `bun test tests/unit/engine/enh-livestock-closure.test.ts` | 15 pass, 1 fail (pre-existing `ledger cash must equal the finance cash balance` in the 3-year tick; colostrum window test passes) |
| `bun test tests/unit/engine/e2-husbandry-followups.test.ts` | 9 pass, 2 fail (pre-existing water-quality salinity and apiary audit assertions; colostrum/mineral tests pass) |
| `bun test tests/unit/engine/livestock-breeding-health.test.ts` | 22 pass, 4 fail (pre-existing) |
| `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts` | 14 pass, 2 fail (pre-existing footbath/parasite assertions) |
| `bun test tests/unit/w3-observation.test.ts` | 8 pass, 1 fail (pre-existing) |

### Module-import check (CN-L)

```
bun -e "import './src/farmbench/engine/livestock-nutrition.ts'"   # exit 0
bun -e "import './src/farmbench/engine/grazing.ts'"               # exit 0
```

### Lint (touched files)

```
bunx biome check <touched files>
```

Remaining diagnostics are pre-existing in unrelated code; no new diagnostics were
introduced by this pass (the new test file is clean).

### Behavior changes recorded for later golden/reference review

- `colostrumFollowup` now posts a balanced `feed` debit / `cash` credit per litre
  fed (`COLOSTRUM_REPLACER_CENTS_PER_LITRE = 500`), which changes cash flow for
  any run that feeds colostrum. Any dated golden/reference artifact that
  exercises colostrum feeding is stale and was **not** regenerated here.
- `assistBirthLivestock` uses the ewe litter accumulator and the shared dam-side
  dystocia synthesis, and the `vet` method now retains a residual severe loss
  chance. Dated artifacts pinning the old one-calf/never-lose behavior are stale.
- The colostrum window closes at age 2 (`ageDays < 2`) rather than age 3.
