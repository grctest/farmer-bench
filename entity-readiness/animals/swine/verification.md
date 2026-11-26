# Verification and evidence ledger — swine audit

## Audit boundary (honoured)

- Worked **exclusively** inside `/workspace/farmer-bench`; wrote only to `entity-readiness/animals/swine/`.
- Read the §1 doc set: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.
- Source-first: findings were formed from current `src/farmbench/**` and `catalog/data/**` **before** consulting any `agent-readiness*`, `code-quality*`, sales or environmental audit. Sibling entity folders were read only to match the deliverable format, never used for this entity's status or IDs.
- No source, test, catalog, configuration or `lat.md/` file was modified. Read-only audit.
- Sibling output folders were not touched.

## What was NOT executed

| Action | Status | Reason |
|---|---|---|
| `bun test` | not run | explicitly prohibited by the audit contract |
| `bun run check` / full check chain | not run | explicitly prohibited by the audit contract |
| Live model provider / `farmbench season` | not run | no operator authorization; prohibited |
| Fixed-seed public-dispatcher probe (`createRun`→`createSession`→`invokeTool`) | not run | requires explicit operator authorization not granted |
| Runtime claim of success for any stage | none | source-only audit may prove defects/impossibilities, not runtime success |

`runtime-probed` evidence count for this audit: **0**.

## Evidence class summary

| Label | Used for | Examples |
|---|---|---|
| `source-verified` | All 15 findings and all 12 stage traces | direct reads of `src/farmbench/**` and `catalog/data/**` with `file:line` |
| `committed-artifact` | Whole-farm reference economics only | `README.md:3-5`, `CHANGELOG.md:5-9`, `docs/reference/scripted-year-baseline.json` (cited, not opened as runtime proof) |
| `runtime-probed` | Nothing | none |
| `historical` | Format reference only | sibling audits read for structure; no status or finding inherited |

Fixed parameters recorded for any artefact cited: seed **3** (published profitable whole-farm seed; seed 1 is not assumed profitable), ruleset **standard** (`livestock.detail='herd'`), opening **default `createRun` opening (layer-only H-001) + `buy_livestock species=swine head<=100 housing=confined`**, horizon **365 days / 1,460 phase ticks**. Where a committed artifact was generated under seeds 1–3, that is stated explicitly and not transferred to the persona.

## Trace completeness by stage

Each stage document contains: public tool/action + exact schema; registration and availability predicate; handler; engine mutation; scheduler/Night caller; persisted state + invariants; observation/alert; ledger/NAV settlement; exact source symbols with `file:line`; evidence matrix; evidence class.

| Stage | Trace complete | Main live caller(s) verified by grep/read |
|---|---|---|
| 1 | yes | `buy_livestock` → `buyLivestock:1114`; `parseAnimalCatalog:17`; `TOOL_REGISTRY:380`; `runTick:80` |
| 2 | yes | `HERD_HOUSING_CAPS:7` → tick `advanceHerdForTick:747-750`; `thermalReserveForHerd:163`; `automation-effects.ts:460` |
| 3 | yes | `evaluateRation` consumer `livestock-husbandry.ts:204`; `heatIntakeFactor` consumer `:411`; `giveColostrum` consumer `registry-livestock-followups.ts:797` |
| 4 | yes | `weatherForRunDay` → `thermalReserveForHerd:178`; `herdDiscipline:410`; `observe-views.ts:1613` |
| 5 | yes | `advanceHerdDisease` call `livestock-tick.ts:752`; `reportDiseaseFollowup:375`; `livestockSaleGate:236` |
| 6 | yes | `advanceHerdGestation` call `livestock-tick.ts:579`; `breedLivestock:213`; `rebreedingStatus` `dairy-operations.ts:654` |
| 7 | yes | `husbandry_task` `animal-care.ts:247`; `recordCareTask:292`; `creditCareReserves:379`; `runNightDomainPasses` |
| 8 | yes | `send_to_processing` `markets.ts:930`; `processorDeliveryAcceptance:623`; `processorTransportSettlement:683`; `transportWelfare:306` |
| 9 | yes | `livestockSaleGate` call sites `markets.ts:991`, `registry-livestock.ts:788`, `registry-livestock-sales.ts:568`; `cullQuoteForHerd` `observe-views.ts:586` |
| 10 | yes | manure accrual `livestock-tick.ts:1066,1087`; `manureProfileIdForSpecies:102`; `apply_manure` handler; `assertManureApplicationRecords` `invariants.ts:291` |
| 11 | yes | death movement `livestock-tick.ts:1174`; `depopulationPlan:182`; `recordDisposalCareTask:500`; `dispatcher.ts#invokeBatch` |
| 12 | yes | `runTick:80` → `createStandardSystems:157`; `assertStateInvariants:89`; `postLedgerEntry:132`; `scoreFarmRun:813`; `computeNav:635`; `invokeTool:798` |

## Caller/unwired checks performed

| Symbol | Defs | Live callers | Result |
|---|---|---|---|
| `advanceReproduction` (`livestock-growth.ts:391`) | 1 | 0 | dead (SW-13) |
| `targetCalvingIntervalDays` (sow) | 1 | 0 | advisory (SW-03) |
| `standstillMiles` (`calibrated-livestock.ts:385`) | 1 | 0 | advisory (SW-02) |
| `ANIMAL_IDS` | 0 | — | absent (SW-12) |
| `sows`/`sowCount`/`maxSows` cap | 0 | — | absent (SW-01) |
| `heatIntakeFactor` | 1 | 4 (husbandry, public barrels) | live but temperature-only (SW-07) |
| `evaluateRation` | 1 | 5 | live but gated (SW-05) |
| `withdrawalTicksRemaining` | 1 | 37 | live across all sale outlets |
| `herdWelfare` / `transportWelfare` | 1 / 1 | 17 / 8 | live in sale + processing paths |
| `feedHazardHealthFactor` | 1 | 2 (tick + def) | live DON health cut |

## Verdict reconstruction

- **Overall: Partially functional.** Technical support exists across all 12 stages, but High findings SW-01–SW-05 break full gate passage for capacity, biosecurity, lifecycle, grading and ration/heat effectiveness.
- **Technical support: Partially functional** — Exposed/Reachable/Executed pass for the core buy/feed/ breed/tick/sell path; Effective fails for stages 1–6, 8–9; Observable fails for ventilation and forged due dates; Repeatable fails for the 160-day cycle.
- **Economic: Not verifiable from this audit** — no probe, no swine-specific committed artifact; the whole-farm reference is seed-dependent and does not exercise the swine enterprise.

## Files produced

`README.md`, `stage-01-identity-catalog-acquisition.md` … `stage-12-profit-invariants-repeatability.md`, `findings-and-fixes.md`, `verification.md` (15 files total).
