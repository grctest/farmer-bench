# Verification — conception-to-weaning farmer

## Method and constraints honoured

- Read all non-test Markdown directly under `lat.md/` (focus: `livestock-systems`, `livestock`, `nutrient-herd-detail`, `community-welfare`, `finance`, `finance-night`, `scoring`, `invariants`, `tool-domains`, `tool-catalog`, `tool-plumbing`, `tools`, `lat.md`, `provenance-integrity`) plus root `README.md` and `CHANGELOG.md`; excluded `lat.md/tests/**` and `lat.md/.cache/**`; did not read `plans/` or `deferred/`.
- Worked source-first: current findings were derived from current `src/farmbench` before consulting sibling `agent-readiness-v6/*` reports; those reports are labelled **historical** leads only.
- **No tests or test commands were run** (`bun test`, `npm test`, check chain, CI). **No fixed-seed dispatcher probe** was performed (explicit operator authorization not given). **No live model provider/LLM API** was invoked. One-off schema introspection of `exportToolSchemas()` was used only to confirm the current provider-facing property lists — it is static schema evidence, not a dispatcher probe and not a runtime success claim.
- No source, test, catalog, config or `lat.md/` file was modified. Only the seven report markdown files in this folder were written.

## Recorded evidence frame

| Field | Value | Source |
|---|---|---|
| Seed | `1` | `src/farmbench/cli/commands/run.ts:262`, `src/farmbench/cli/commands/smoke.ts:37` |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig:233` |
| Livestock detail | `individual` | `src/farmbench/engine/run-config.ts:235` |
| Opening scenario | single herd `H-001`, `layer`, 60 head, 48,000¢ — no breedable herd | `src/farmbench/engine/scenario.ts#LIVESTOCK:223–237` |
| Horizon | 365 days × 4 phases = 1,460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR/#PHASES_PER_DAY/#TICKS_PER_CROP_YEAR` |
| Runtime behaviour | **not re-probed** | operator constraint |

## Section 4 symbol verification table

Every symbol named in the prompt was located at its current owner and checked for a live caller. "Live" means reached from registry/dispatcher or the Night/scheduler path.

| Area | Prompt-named symbol (current owner) | Verified |
|---|---|---|
| Registry/dispatcher | `tools/registry.ts#TOOL_REGISTRY` (844), `#providerVisibleTools` (968), `#exportToolSchemas` (1157), `#availableToolsForState` (1054), `runner/tool-validation.ts#validateToolArgs` (252), `tools/registry-types.ts#normalizeToolArgKeys` (354), `runner/dispatcher.ts#invokeTool` (944)/`#invokeToolCore` (1084) | source-verified; duplicate names throw at construction (908–917); 9 `LIVESTOCK_ONLY_TOOLS` gated (1041–1078); provider schema omits `manage_livestock` targeting keys → CW-C1 |
| Breeding handlers | `registry-livestock-husbandry.ts#breedLivestock` (224), `#assistBirthLivestock` (771), `#manageLivestockHusbandry` (79); `registry-livestock.ts#manageLivestock` (251), `#MANAGE_LIVESTOCK_ACTIONS` (3597) | source-verified; all live; `wean` not advertised → CW-L5 |
| Conception | `livestock-ration.ts#conceptionProbability` (532), `#dystociaRisk` (597); `advanced-reproduction.ts#SYNC_PROTOCOLS` (52), `#scheduleSyncProtocol` (158), `#advanceReproductionNight` (232) | source-verified; `insemination` not threaded by live caller → CW-M1; lifetime cap → CW-M4 |
| Gestation/calving | `livestock-breeding.ts#BREEDING_WINDOWS` (39), `#advanceGestation` (66), `#advanceHerdGestation` (237), `#thiConceptionPenalty` (346), `#gestationLossProbability` (357); `livestock-tick.ts#advanceHerdForTick` (727); `livestock-husbandry.ts#dystociaAtCalving` (624); `care.ts#damSideDystociaRisk` (792) | source-verified; two new penalty symbols are live at their current owners; head-only calving patch → CW-H1 |
| Neonatal | `foundation.ts#foundationToolEntries` (give_colostrum at 179–186); `registry-livestock-followups.ts#manageLivestockFollowups`/`#colostrumFollowup` (939)/`#mineralsFollowup` (688); `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` (38), `#colostrumStatus` (382), `#giveColostrum` (465), `#colostrumMortalityInputs` (406), `#mineralBalancingDose` (316), `#assessCopperPoisoning` (558), `#applyNightlyCopperDose` (926) | source-verified; CW-H3/CW-M2/CW-M3/CW-L1/CW-L2 |
| Growth/mortality | `livestock-depth.ts#bodyConditionScore/#bcsTrend`; `livestock-growth.ts#weightAtAgeKg/#weanEligibility/#weanedHeadPremiumCents`; `livestock-tick-helpers.ts#herdSufficiency` (and `#settleMortality` 387); `livestock-reserves.ts#dailyMortality` (194); `livestock.ts#createLivestockSystem` | source-verified; mortality runs only through `dailyMortality` + `colostrumMortalityInputs`; no `mortalityCheck` symbol remains (C-01 resolved) |
| Sale gates | `livestock-sale-gate.ts#livestockSaleGate` (471), `#LIVESTOCK_SALE_GATE_CODES`; `registry-livestock.ts#sellLivestock` (2720)/`#liveHeadSaleGateBlock` (2640); `registry-livestock-sales.ts#sellLivestockProduct` (476)/`#PRODUCT_PRICE_ARGS` (206); `registry/markets.ts#marketsToolEntries` (`send_to_processing` gate at 1533) | source-verified; seven call sites of the authoritative gate across six files; product-sale once-key gap → CW-M5 |
| Observation/durability | `observe.ts#buildObservation`; `observe-alerts.ts#noticeEnablingTool` (4564); `zone-observability.ts#livestockNavValueCents` (321); `scoring.ts#scoreFarmRun`; `state/invariants.ts#assertStateInvariants`; `state/invariants-livestock.ts#assertLivestock` | source-verified; calving-due rollover published (C-02 resolved); `calvingDate` unrolled → CW-L3 |

## Gate summary (all stages)

| Stage | E | R | X | F | O | S | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Orientation | **FAIL** (C1) | PASS | PASS | PASS | PASS | PASS | PASS |
| 2 Conception | **FAIL** (C1, M1) | PASS | PASS | PASS | PASS | PASS | sync **FAIL** (M4) |
| 3 Gestation | PASS | PASS | PASS | PASS | PARTIAL (L3) | PASS | PASS |
| 4 Calving | **FAIL** (C1) | PASS | PASS | PARTIAL (H1) | PASS | **FAIL** (H1) | PASS |
| 5 Neonatal | PARTIAL (L2) | PASS | PASS | PARTIAL (H3) | PARTIAL (L1) | **FAIL** (M2/H3) | **FAIL** (M3/H3) |
| 6 Weaning/sale | PARTIAL (L5) | PASS | PASS | PASS | PASS | PARTIAL (M5/L6) | PARTIAL |
| 7 Profit | **FAIL** (C1) | PASS | PASS | PARTIAL (H1) | PASS | **FAIL** (H1) | Not verifiable |

E=Exposed, R=Reachable, X=Executed, F=Effective, O=Observable/recoverable, S=Settled/durable.

## Evidence-class labels used

- **source-verified** — every finding and every trace row derived from current `src/farmbench` files/symbols in this run.
- **committed-artifact** — `docs/reference/tools/livestock.json` (136-property `manage_livestock` schema, same omissions) and `docs/reference/scripted-year-baseline.json` (3 attempts, all `profitable:false`). Dated evidence, not proof of runtime behaviour.
- **historical** — sibling `agent-readiness-v6` findings (BG-*, ARF-*, CN-*, COW-F-*) used only as leads and re-derived or explicitly scoped out.
- **runtime-probed** — none. No dispatcher run, no test command, no live provider.

## What is not verifiable from source alone

1. That any fixed-seed (`1`) 365-day agent run reaches a terminal state without a harness fault — the dispatcher path was not exercised.
2. That this persona can be profitable. Source shows a missing value settlement (CW-H1), a bypassable chain (CW-H2) and no committed calf-crop reference; it cannot prove a positive or negative economic outcome for a real run.
3. That a particular calving/dystocia/colostrum draw succeeds on seed `1`; only the seeded authorities and their gating are source-verified.

## Resolution status summary

- **Resolved and not re-reported:** C-01 (no `mortalityCheck` shim; live neonatal mortality via `dailyMortality`/`colostrumMortalityInputs`), C-02 (`calvingDue.dueDay`/`dueYearIndex` with `forecastOnly`), sync AI year rollover, unique ET id, sale-gate parity across outlets.
- **Partially closed:** C-04 (scratch-file count; housekeeping, outside live source).
- **Out of persona scope:** embryo transfer donor-stamp clearing, index-based mate selection/growth-EPD settlement, ration optimisation, price strategy.
