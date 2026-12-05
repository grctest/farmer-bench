# Verification — chicken farmer (source-only)

## Method and constraints honoured

- Manual source audit only: read/glob/grep + `lat_locate/lat_search`. **No bash/shell, no tests, no lint/typecheck, no `lat check`, no live providers, no runtime probes.** Nothing outside `prompt_results/agent-readiness-v6/chicken-farmer/` was modified.
- Runtime behaviour is **not** claimed anywhere below. Claims are labelled **source-verified** (current code traced), **committed-artifact** (dated repo artifact), or **historical** (prior-audit lead re-verified against current source).
- Lat reading: all non-test `lat.md/*.md` files exist directly under `lat.md/` (61 entries listed); the prompt-named `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` **do not exist** (`lat_locate` found no matching sections) — design intent was reconstructed from `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `machinery-labor.md`, `compliance-trade.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `scheduler.md`, `crops.md` (feed/housing edges), `tools.md`, plus root `README.md`/`CHANGELOG.md`. This missing-doc drift is shared across all three v6 scenarios (see each findings file).

## Dispatch chain traced (all stages)

`TOOL_REGISTRY` construction (duplicate-name throw, `registry.ts:584-650`; zero `placeholder: true` in `src/`) → `providerVisibleTools`/`exportToolSchemas` (`registry.ts:771,837`; generated fallback schemas closed, hand-written schemas kept) → `availableToolsForState` (`registry.ts:745`) → `invokeTool`/`invokeToolCore` (idempotency, phase/round/bankruptcy/capability gates, `dispatcher.ts:967-1409`) → `validateToolArgs` + `normalizeToolArgKeys` (`tool-validation.ts:106`, `registry-types.ts:358`) → handlers → engine mutations → Night callers in `runNightDomainPasses` (`labor-system.ts:818-856`, owner-only included `:922-951`) → `buildObservation` → `postLedgerEntry` (balanced-only) → `scoreFarmRun` → `assertStateInvariants` at every tick (`tick.ts:116-118`).

## Named-symbol reality check (prompt §4)

All verified present with live callers (source-verified): `poultryToolEntries`, `registerPoultryCycle`, `advanceHatcheryNight`, `advanceLayerProgramNight`, `layerProductionFactor`, `poultryNextActions`, `poultryFlockObservation` (caller `observe-alerts.ts:3117`), `procedureAdjustedSaleCents` (callers `registry-livestock.ts:2480,2645`), `manageLivestock`, `buyLivestock`, `animalCareToolEntries`, `speciesHusbandryToolEntries`, `predationToolEntries`, `sellLivestockProduct`, `speciesForLivestockProduct`, `marketsToolEntries`, `livestockSaleGate`, `assertPoultryState`, `assertPredationState`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `INCUBATION_DAYS/PULLET_REARING_DAYS/BROILER_GROWOUT_DAYS`, `SPECIES_LIFECYCLE_BASELINES`, `reserveCoverageDays`, `dailyMortality`, `checkHousingCapacity`, `createLaborSystem`.

## Historical IDs re-verified

| ID | Prompt note | Current status (source-verified) |
|---|---|---|
| CHK-02 | one `set_eggs` plans ≤12 batches; skill ignored; unified gate | **Partially resolved:** engine plans 12 batches and returns `batchesPlanned` (`poultry.ts:219-256`); caller `skill` filtered (`input-schema-fallbacks.ts:982`); unified `livestockSaleGate` at all outlets. **But** the tool layer drops `batchesPlanned/expectedPlacementDays` → CHK-V6-03 |
| CHK-01 | no fixed-seed layer/broiler margin; mixed reference unprofitable seeds 1–3 | **Still open** → CHK-V6-02 (High, economic Not verifiable) |

## Gate summary

Exposed ✓ (one entry/tool, closed schemas, no placeholders) · Reachable ✓/Partial (CHK-V6-01 registration trap, CHK-V6-04 registered-only chore) · Executed ✓ (Night callers live, incl. owner-only) · Effective Partial (CHK-V6-01 production, CHK-V6-06 maturity) · Observable Partial (CHK-V6-03/07 dropped fields) · Settled ✓ in source (balanced ledger, lot-based NAV, invariants) · Repeatable/economical **Not verifiable** (no persona run).

## Not verified (explicitly)

Dispatcher runtime success for any call; 365-day terminal reachability; seed-7 (or any seed) profit; FCR/grade realised prices; performance. Proposed regressions in `findings-and-fixes.md` are designs for a future authorised run, not results.
