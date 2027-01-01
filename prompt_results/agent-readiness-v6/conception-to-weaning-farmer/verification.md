# Verification — conception-to-weaning farmer

Verification date: 2026-12-29. Scope: current working tree (`src/farmbench/**`
and `lat.md/**`). No source, test, catalog, config or `lat.md/` file was
modified.

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | All findings, traces and arithmetic below; read directly from current `src/` |
| `runtime-probed` | **None** — no fixed-seed public-dispatcher probe was authorized |
| `committed-artifact` | None relied upon |
| `historical` | Only for the re-audit guard items (prior audit lead ids) |

No claim of runtime success is made. Source-derived arithmetic is used only to
prove impossibility (F-05) and to explain constant values.

## Target configuration recorded for evidence

| Field | Value | Source |
|---|---|---|
| Seed plan | `--seed 1` | prompt |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Livestock detail | `individual` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | `buildStartingState(catalog)` — one 60-head layer herd | `src/farmbench/engine/scenario.ts` (`LIVESTOCK`) |
| Horizon | 365 days, 4 phases/day, 1,460 ticks | README / clock |

## Source symbol anchors

All symbols named by the prompt plus the two remediation notes were resolved in
current source. "Occurrences" counts literal matches across `src/**/*.ts`.

| Anchor | File | Symbol | Exported | Occurrences |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 7 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 49 |
| `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | yes | yes | yes | 17 |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` | yes | yes | no (module-private) | 2 |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock` | yes | yes | no (module-private) | 2 |
| `src/farmbench/engine/livestock-ration.ts#conceptionProbability` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-ration.ts#dystociaRisk` | yes | yes | yes | 15 |
| `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS` | yes | yes | yes | 5 |
| `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` | yes | yes | yes | 3 |
| `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` | yes | yes | yes | 31 |
| `src/farmbench/engine/livestock-breeding.ts#advanceGestation` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` | yes | yes | yes | 3 |
| `src/farmbench/engine/care.ts#damSideDystociaRisk` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus` | yes | yes | yes | 16 |
| `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-nutrition.ts#colostrumMortalityInputs` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` | yes | yes | yes | 13 |
| `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` | yes | yes | yes | 15 |
| `src/farmbench/engine/livestock-depth.ts#bcsTrend` | yes | yes | yes | 11 |
| `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | yes | yes | yes | 17 |
| `src/farmbench/engine/livestock.ts#createLivestockSystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` | yes | yes | no (module-private) | 11 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | 9 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 41 |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | 11 |
| `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-growth.ts#weanEligibility` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-growth.ts#weanedSaleProductId` | yes | yes | yes | 8 |
| `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup` | yes | yes | no (module-private) | 3 |

`breedLivestock`, `assistBirthLivestock`, `sellLivestock` and `weanFollowup` are
intentionally module-private handlers in the prior stub report's "unexported"
note; they are reached through their exported dispatchers (`manageLivestock`,
`manageLivestockHusbandry`, `manageLivestockFollowups`), not a missing export.

## Re-audit guard verification

### C-01 — `mortalityCheck` compatibility stub (previous status: open, High)

`rg -n "mortalityCheck" src tests` returns a single comment line
(`src/farmbench/engine/livestock-tick.ts:3`) and no definition, export or caller.
Live neonatal mortality is:

1. `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` calls
   `colostrumMortalityInputs(herd, clock)` (line ~327) → `neonatalMortality`
   (line ~329).
2. `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` passes
   `neonatalMortality + damDiseaseNeonatal` into `settleMortality`
   (line ~1577).
3. `settleMortality` calls `dailyMortality` (line ~444) and folds
   `neonatalMortality` into `extraMortalityRate`.
4. The legacy `updateLivestockExtended` (`src/farmbench/engine/livestock.ts:139`)
   has no `src/` caller and is imported only by
   `tests/unit/engine/livestock.test.ts`.

**Status: Resolved (source-verified).** No shim remains.

### C-02 — `calvingDue.dueDay`/`dueYearIndex` with `forecastOnly`

Confirmed in `src/farmbench/engine/observe-views.ts` (the `calvingDue` block
spreads `dueDay`, `dueYearIndex`, and `forecastOnly` when set) and
`src/farmbench/tools/registry/foundation.ts` (the processor pickup companion
copy). **Status: Resolved (source-verified).**

### C-04 — scratch files

Not a source/agentic finding; no action taken in this report.

## Docs read (first, and only)

All non-test Markdown files directly under `lat.md/` (excluding
`lat.md/tests/**` and `lat.md/.cache/**`) were read, including the specifically
named: `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`,
`community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`,
`invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`,
`tools.md`, `lat.md`, `provenance-integrity.md`, plus root `README.md` and
`CHANGELOG.md`. `plans/` and `deferred/` were not read.

## Verification commands (read-only)

- `rg -n` symbol resolution across `src/farmbench/**/*.ts`.
- `rg -n "mortalityCheck|updateLivestockExtended" src tests`.
- `rg -n` for registry/schema availability (`LIVESTOCK_ONLY_TOOLS`,
  `MANAGE_LIVESTOCK_ACTIONS`, `fallbackArgKeysFor`, `ALL_TOOL_ARG_KEYS`).
- `python3 -c` read of `src/farmbench/catalog/data/animals/animals.json` and
  `src/farmbench/tools/input-schema-fallbacks.json` to confirm catalog purchase
  ages and raw arg-key membership.
- No tests, no full check chain, no live provider, no dispatcher probe.

## Residual uncertainty

- Runtime execution, exact seeded outcomes and profitability were not probed.
- The F-01 diagnosis is source-level; because dispatch does not roll back a
  partial legal call, a runtime probe is still recommended to confirm the
  observed dressing (the code path is unambiguous: `daysSinceBirth` stays
  undefined through `advanceHerdForTick` and `weanFollowup` defaults it to 0).

## Post-implementation verification (2026-12-30)

Evidence class: **runtime-probed** for the targeted unit/dispatcher tests below;
all changes are also source-verified against the implementation.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-conception-weaning.test.ts` | **PASS** — 21 tests, 0 failures (F-01..F-10 positive/negative regressions) |
| `bun test tests/unit/entity-readiness/animals-beef-cow-calf.test.ts` | **PASS** — 30 tests, 0 failures |
| `bun test tests/unit/agent-readiness-v6-breeding-genetics.test.ts` | **PASS** — 16 tests, 0 failures |
| `bun test tests/unit/agent-readiness-v6-colostrum-neonatal.test.ts` | **PASS** — 23 tests, 0 failures |
| `bunx biome check <15 touched source/test files>` | **PASS (exit 0)** — no errors; 22 pre-existing warnings and 2 infos only |
| `lat check` | **exit 1** — 256 repository-wide pre-existing diagnostics (broken unrelated symbol links and test `@lat` sections); no diagnostic names a line changed by this task. The new test's `@lat` tag was removed so it adds none. |

Touched files checked: `src/farmbench/engine/livestock-husbandry.ts`,
`src/farmbench/engine/livestock.ts`, `src/farmbench/engine/observe-alerts.ts`,
`src/farmbench/engine/observe-views.ts`,
`src/farmbench/engine/state/invariants-livestock.ts`,
`src/farmbench/tools/input-schema-fallbacks.ts`,
`src/farmbench/tools/livestock/livestock.ts`,
`src/farmbench/tools/livestock/registry-livestock.ts`,
`src/farmbench/tools/livestock/registry-livestock-followups.ts`,
`src/farmbench/tools/livestock/registry-livestock-depth.ts`,
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts`,
`src/farmbench/tools/registry.ts`,
`src/farmbench/tools/registry/animal-care.ts`,
`src/farmbench/tools/registry/markets.ts`,
`tests/unit/agent-readiness-v6-conception-weaning.test.ts`, plus
`lat.md/livestock-systems.md`, `lat.md/tool-domains.md` and
`lat.md/tool-plumbing.md`.

No full suite, build, golden/reference regeneration or provider run was executed,
per the task's narrow verification rule.
