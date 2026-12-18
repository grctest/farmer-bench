# Verification — reality vs intent

## Method and constraints honored

- Read all non-test `lat.md/*.md` docs plus root `README.md` and `CHANGELOG.md` first; then traced current source from `TOOL_REGISTRY` through schema/validation/dispatch to handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants.
- **No `bun test`, check chain, CI, or live model provider.** No fixed-seed public-dispatcher probe (operator did not authorize one). No source, test, catalog, config or `lat.md` modification. No subagents. Runtime behavior was **not re-probed**; all findings are derived statically.
- Seed, ruleset, opening scenario and horizon recorded in `README.md`. Committed artifacts (`docs/reference/tools/*.json`) are treated as dated evidence and cross-checked against current source; they are not proof of runtime behavior.

## Registry / dispatcher verification (source-verified)

| Symbol | Verified behavior | Evidence |
|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | Immutable sorted superset; `TOOL_BY_NAME` asserts uniqueness at construction; spreads `advancedReproductionToolEntries` at line 211. | source-verified |
| `#providerVisibleTools` / `#isAgentAdmitted` | Non-placeholder, agent-safe tools only; placeholder tools stay registered but hidden from providers. | source-verified |
| `#availableToolsForState` | Phase + `prerequisite` + `available` + `LIVESTOCK_ONLY_TOOLS` gate; `schedule_sync_protocol`/`transfer_embryo` hidden until `hasDomain(state,'livestock')`; `sell_product` additionally allowed for value-added inventory. | source-verified |
| `#exportToolSchemas` / `#fallbackInputSchema` / `#mutationToolArgKeys` | Provider schemas are closed (`additionalProperties:false`); mutation keys narrowed to description words — root of BG-C1. | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor` | Generated table + handler maps + common keys; `REPRODUCTION_HANDLER_ARG_KEYS` covers sync/transfer; `V6_MANAGE_LIVESTOCK_ACTION_KEYS` does not cover the breed keys. | source-verified |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | Ajv validation against `validationInputSchema ?? inputSchema`; `unsupportedArgs` policy; `FARMBENCH_STRICT_SCHEMAS` gate. Domain-wide schema still accepts `method`/`sireId`, so the defect is provider-surface-only. | source-verified |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | Mirrors snake_case ↔ camelCase so provider `herd_id` reaches handlers reading `herdId`. | source-verified |
| `src/farmbench/runner/dispatcher.ts#invokeTool` / `#invokeToolCore` | Content-hash idempotency key + callId fingerprint with three-strike phase lock; round budget; JSON/byte/undefined/phase/bankruptcy guards; closed-schema validation; no batch rollback (`sessions/manager.ts` cap is separate). | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | Called by tick (`engine/tick.ts:117`), effects (`effects.ts:115`), dispatcher commit (`dispatcher.ts:1620`), snapshots and facade. | source-verified |

## Symbol inventory (all named in the prompt traced)

**Genetics / orientation**
- `registry/advanced-systems.ts#advancedSystemsToolEntries` → `get_genetics` (stage 1).
- `livestock/registry-livestock-depth.ts#getGeneticsStatus` — paging/candidates/replacement (stages 1, 2, 6).
- `livestock-genetics.ts#selectMatings`, `#selectionIndex`, `#inbreedingCoefficient`, `#pedigreeInbreedingPct`, `#ledgerBreedingCandidates`, `#resolveCalvingGenetics`, `#geneticsBookValueAdjustment`, `#syncProtocolConception`, `#dairyPeakYieldKgForHerd`, `#epdGrowthMultiplier` (stages 2–7).

**Breeding / reproduction**
- `livestock/registry-livestock-husbandry.ts#breedLivestock`, `#pregnancyCheckLivestock`, `#parturitionLivestock` (stage 3).
- `livestock-breeding.ts#breedingReady`, `#advanceGestation`, `#advanceHerdGestation`, `#gestationLossProbability`, `#thiConceptionPenalty`, `#defaultCullPriceCentsPerHead`, `#cullValueCents` (stages 3, 5).
- `registry/advanced-reproduction.ts#advancedReproductionToolEntries`; `advanced-reproduction.ts#scheduleSyncProtocol`, `#advanceReproductionNight`, `#transferEmbryo`, `#advancedReproductionAlerts` (stage 4).
- `livestock-ration.ts#conceptionProbability`, `#heatFertilityFactor`, `#SEMEN_FEES_CENTS` (stages 3, 4).

**Persistence / value**
- `livestock-cohorts.ts#appendGeneticsRecord`, `#GENETICS_LEDGER_CAP`, `#ensureIndividuals`, `#expressEpd`, `#saleGateForHerd`, `#nextGeneticsRecordSequence`, `#writeHerdCalvingGenetics`, `#livestockNavValueCents` owner (`zone-observability.ts`) (stages 5–7).
- `livestock-sale-gate.ts#livestockSaleGate`, `livestock-husbandry.ts#arrivalStandstill`, `livestock/registry-livestock-sales.ts#sellLivestockProduct`, `livestock/registry-livestock.ts#sellLivestock`, `registry/markets.ts#marketsToolEntries` (stage 5).
- `engine/observe.ts#buildObservation`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` (all stages).

## Caller searches performed (no-live-caller checks)

- `geneticsBookValueAdjustment`: callers only `registry-livestock-depth.ts#auctionBookValueCentsPerHead` and auction branch → auction-only settlement (BG-L2).
- `dairyPeakYieldKgForHerd`: live caller `livestock-tick.ts:1600` → EPD yield is live.
- `advanceAnimalsGrowth`: only `livestock-detail-tick.ts:402`, **without `epds`** → growth EPD dead (BG-H2).
- `sireEpdHerdProjection`: `livestock-tick.ts:1737` writes `sireGrowthProjection` observation field only; `observe-alerts.ts:4322` advisory.
- `embryoDonorGenetics`: one write (`advanced-reproduction.ts:444`), one read (`livestock-cohorts.ts:1433`), zero clears → F-BG-09 open (BG-H1).
- `appendGeneticsRecord`: live callers in buy, breed, parturition, detail tick, animal-care; no dedupe inside helper (BG-M2).
- `writeHerdCalvingGenetics`: only `registry-livestock-husbandry.ts#parturitionLivestock:1536`.
- `advanceReproductionNight`: documented Night caller (`lat.md/livestock-systems.md#Advanced reproduction`); source-verified as a function with a live Night wiring per docs; **not runtime-probed**.

## Source-derived arithmetic / impossibility checks

- Cow gestation 283 d and ewe 147 d fit inside the 365-day horizon from a day-1 service; sync AI adds 7–14 d — a single calving is reachable in-season (source-verified arithmetic, not a runtime claim).
- Inbreeding ceiling 6.25%: depth-4 base `100/2**4 = 6.25`, per shared ancestor `3.125`; two shared ancestors reach the ceiling and are rejected by `selectMatings` (source-verified arithmetic).
- Ledger cap 400 rows with 200-row max page and `ledgerCursor` — paging can traverse the whole ledger (source-verified).
- Sync cap 8 with no pruning of completed records → permanent dead-end after 8 protocols (BG-M1, source-verified).
- Embryo transfer 250,000 c at 0.5 success: expected cost per successful pregnancy 500,000 c; no source-derived mechanism guarantees that premium inside one season (source-verified arithmetic; economic viability not established).

## Evidence-class summary

- **source-verified:** all stage traces, all findings, caller searches and arithmetic.
- **committed-artifact:** exported tool schemas in `docs/reference/tools/{genetics,livestock,livestock-7,livestock-9}.json`; dated evidence only.
- **historical:** BG-15, BG-16, BG-17 resolutions and F-BG-09 lead from the prompt's post-remediation notes; re-derived against current source in `findings-and-fixes.md`.
- **runtime-probed:** none. No claim of runtime success, seed-specific profitability, or dispatcher path execution is made anywhere in this report.
