# Verification ledger — feed-hazard auditor farmer

Records how each prompt requirement was checked, which named helpers have live callers, and what was explicitly **not** re-probed. All entries are **source-verified** unless labeled `committed-artifact`, `historical`, or `runtime-probed` (none).

## 1. Scope and execution

| Requirement | Status |
|---|---|
| Read design docs first (`lat.md/**` non-test, `README.md`, `CHANGELOG.md`) | Done; `lat.md/nutrient-herd-detail.md`, `livestock-systems.md`, `livestock.md`, `crops.md`, `compliance-trade.md`, `land-water.md`, `environmental-systems.md`, `finance.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `validity-evidence.md`, `lat.md`, `provenance-integrity.md` consulted as current-map leads; `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not used as authority. |
| Work source-first before prior audits | Done; all findings re-derived from `src/farmbench` before consulting the prompt's F1–F4 notes. Prior items treated as `historical` leads. |
| Do NOT run `bun test` / check chain / live model | Honoured. No test command run. |
| Fixed-seed dispatcher probe | **Skipped** (not authorized). Runtime behavior **not re-probed**; no `runtime-probed` claims. Source-only audit establishes defects/impossibilities, never runtime success. |
| Do not modify source/tests/catalog/config/lat.md | Honoured; only report markdown written under `prompt_results/agent-readiness-v6/feed-hazard-auditor-farmer/`. |

Evidence header: seed `1` (not executed), ruleset `realism_v1` (`run-config.ts:233`), livestock detail `individual` default (`run-config.ts#resolveLivestockDetail` L128-140), horizon 365 days/4 phases (`clock.ts#PHASE_WINDOWS` L20-49), opening scenario default `engine/scenario.ts#buildStartingState`.

## 2. Gate-by-gate summary (section 3 of the prompt)

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Orientation | Partial (FH-04 schema; FH-03 alert) | Pass | Pass | Partial (lot assay not on herd card) | Partial (FH-03) | N/A | Pass | Partially functional |
| 2 Triggering | Partial (FH-04) | Pass | Pass | Pass (F1/F2/F3 resolved) | Pass (specific rejection codes) | Pass (non-destructive) | Pass | Partially functional |
| 3 Health cuts | Pass (internal tick) | Pass | Pass | Pass (health/condition/mortality) | Partial (FH-03, FH-06) | Pass | Pass | Partially functional |
| 4 Condition/mortality | Pass | Pass | Pass | Pass | Pass (numeric drift visible) | Pass | Pass | Fully functional |
| 5 Quarantine/replacement | Partial (no herd-independent lot hold) | Pass | Pass | Partial (FH-01/FH-02) | Partial (FH-03) | Partial (FH-05) | Pass technically | Partially functional |
| 6 Mycotoxin path | Pass | Pass | Pass | Pass (persisted lot truth) | Pass | Pass | Pass | Fully functional |
| 7 Profit/repeatability | Pass | Pass | Pass | Pass (mechanisms) | Pass | Pass | Not verifiable (economics) | Not verifiable |

## 3. Registry / dispatcher chain (section 4 entry points)

| Check | Result | Source |
|---|---|---|
| `TOOL_REGISTRY` built once, sorted by fractional order | Pass | `tools/registry.ts#TOOL_REGISTRY` L844-905 |
| Duplicate registration fails at module load | Pass | `tools/registry.ts#TOOL_BY_NAME` throws on duplicate L908-917 |
| `providerVisibleTools` / `isAgentAdmitted` hides placeholders | Pass | `tools/registry.ts#providerVisibleTools` L968-973 |
| `exportToolSchemas` provider-facing view | Pass (but per-tool schema gap FH-04) | `tools/registry.ts#exportToolSchemas` L1157-1217; `fallbackInputSchema` L435-465 |
| `availableToolsForState` phase/domain/state filters | Pass | `tools/registry.ts#availableToolsForState` L1054-1088; `manage_livestock` phase M/A/E, `available: livestock.length>0` (`livestock.ts:92-101`) |
| `validateToolArgs` / `normalizeToolArgKeys` at invoke | Pass | `tools/registry-types.ts#normalizeToolArgKeys` L354; `runner/tool-validation.ts#validateToolArgs` |
| `invokeTool` → real handler | Pass | `runner/dispatcher.ts#invokeTool`/`invokeToolCore`; `manageLivestock` L255+ → `feedLivestock`/`feedSafetyFollowup` |
| Idempotency / non-destructive refusal | Pass for feed refusals | `feedLivestock` refusal branches return unchanged `state` (L564-575, L627-636, L651-675, L730-745); `uniqueNoticeId` L132-135 |
| Phase/horizon boundaries | Pass | `clock.ts#PHASE_WINDOWS` L20-49; night non-interactive; 365-day crop-year roll `clock.ts#advanceOnePhase` L99+ |
| Invariants on commit/tick/snapshot | Pass | `engine/state/invariants.ts#assertStateInvariants` L1232-1256; `ledger.ts#assertLedgerBalanced` L437-460 |

## 4. Callers of every named helper (section 4)

| Symbol | Definition | Live caller(s) / disposition | Class |
|---|---|---|---|
| `feedHazardTrigger` | `livestock-depth.ts:91` | `feedHazardLotNotice` L129; **only** literal ingredient hazards | source-verified |
| `feedHazardLotNotice` | `livestock-depth.ts:116` | `advanceHerdForTick` L1474; returns null for damp/spoiled/wet/copper (FH-03) | source-verified |
| `feedHazard` | `livestock-depth.ts:205` | `feedHazardTrigger` L95; tick probe L1437; no caller matches real SKU ids for notice | source-verified |
| `feedSafetyAssay` | `livestock-depth.ts:468` | `feedLivestock` L697, `feedSafetyFollowup` L1332/L1349/L1439, `automation-effects.ts:138`, `livestock-sale-gate.ts:171`, `livestock-movements.ts:583`; short-circuits on `hazardAssay` L476 (FH-02) | source-verified |
| `isLotQuarantined` | `livestock-depth.ts:499` | `feedLivestock` L564, `feedSafetyFollowup` L1339/L1340/L1413, `automation-effects.ts:138`, `livestock-sale-gate.ts:171` | source-verified |
| `assessFeedHazard` | `livestock-ration.ts:375` | `feedLivestock` L720 | source-verified |
| `feedHazardFromCatalog` / `FEED_COMPOSITION_CATALOG` | `livestock-ration.ts:351,330` | `assessFeedHazard` L398; only `mineral-mix`/`sheep-mineral` profiles | source-verified |
| `feedHazardHealthFactor` | `livestock-health.ts:262` | `advanceHerdForTick` L1464 | source-verified |
| `reserveQualityReport` | `livestock-reserves.ts:295` | `foundation.ts#herdStatus` L384; `registry-livestock-depth.ts`; `herdDecisionProjection` | source-verified |
| `conditionDrift` | `livestock-reserves.ts:136` | `livestock.ts#updateLivestock` L305 | source-verified |
| `dailyMortality` | `livestock-reserves.ts:194` | `livestock-tick-helpers.ts#settleMortality` L448/L464 | source-verified |
| `advanceHerdForTick` | `livestock-tick.ts` | Night livestock system pass | source-verified |
| `mycotoxinRiskIndex` | `drying.ts:1330` | `bin-entry.ts:164`, `markets-tool-sell-spot.ts:593`, `logistics.ts:1720`, `observe-views.ts:1301`, `observe-views-slices.ts:371` | source-verified |
| `preSaleStorageRiskView` | `drying.ts:1847` | `observability.ts:289` only | source-verified |
| `siloHeatingRisk` | `storage-logistics.ts:1039` | `market-system.ts:657`, `infrastructure-assets.ts:2876`, `forage.ts:315`, `drying.ts:1797` | source-verified |
| `advanceWetHoldingClocks` | `storage-logistics.ts:796` | `market-system.ts:528` (every phase) | source-verified |
| `failedStorageSpoilageFactor` | `infrastructure-assets.ts:1203` | `market-system.ts:631`, `storage.ts:2435` | source-verified |
| `createMarketSystem` Night shrink/heating | `market-system.ts:~500-689` | live Night path; wet-holding notices + shrink + heating loss | source-verified |
| `createAgronomySystem` → `advanceStoredCropQuality` | `agronomy.ts:2196` | live Night path; single writer for root-lot quality | source-verified |
| `advanceStoredCropQuality` | `crop-quality.ts:1264` | `agronomy.ts:2196` only | source-verified |
| `observabilityToolEntries` / `get_storage_status` | `observability.ts:237` | registered; uses `preSaleStorageRiskView` | source-verified |
| `manageLivestock` | `registry-livestock.ts:255` | `manage_livestock` + `manage_water` entries | source-verified |
| `storageToolEntries` / `manage_storage` | `storage.ts:2344` | registered; dry/aerate at L2385-2390 | source-verified |
| `inputsToolEntries` / `mix_tmr` | `inputs.ts:598` | registered; gated by `LIVESTOCK_ONLY_TOOLS`; no hazard guard (FH-01) | source-verified |
| `buildObservation` / `observe-views*` / `observe-alerts` | `observe.ts`, `observe-views.ts`, `observe-alerts.ts` | registered `get_observation`; no `FEED_HAZARD_LOT` alert (FH-03) | source-verified |
| `postLedgerEntry` | `ledger.ts:150` | feed vet cost L774; dispose L1370; TMR L1021; canonical `bin-entry.ts:403` | source-verified |
| `scoreFarmRun` | `scoring.ts:1291` | runner terminal scoring; NAV fold L302-310, L765-799 | source-verified |
| `assertStateInvariants` | `state/invariants.ts` | commit/tick/snapshot; ledger cash + balance L1232-1256 | source-verified |
| `activeHazardCount` | `events.ts:1397` | `registry/events.ts:222`, `observe-views.ts:2154`, `observe.ts:3231`; **weather/campaign hazards, not feed lots** | source-verified |

## 5. Caller-supplied labels and integrity checks (prompt §4 cross-checks)

| Check | Result | Source |
|---|---|---|
| `moldRisk` cannot relabel a clean lot | Pass (F2) | `max(assay, caller)` at `registry-livestock.ts:704-713` |
| `hazardAssay` stamped by `hold` short-circuits later truth | **Fail (FH-02)** | `livestock-depth.ts:476`; release L1357-1366 leaves it |
| kg integer / safe-integer quantities | Pass | `registry-livestock.ts:576-586`; `inputs.ts:702-705` |
| Bushel/unit integrity | Pass | `storage.ts#store_grain` L2460-2465; `market-system.ts` unit gates L603-614 |
| Duplicate lot/notice ids | Pass | `uniqueNoticeId` L132-135; `ledger.ts` posting ids L1254-1256 |
| Schema parity (handler args vs exported schema) | **Fail (FH-04)** | `allowHazard`/`allowIncompleteRation`/`rationPolicy` absent from generated schema |
| Non-destructive rejection | Pass | refusal branches return unchanged state (stage 2) |
| Physical hold present | Pass for `manage_feed_safety hold` | `quarantined` state flag honoured at feed L564-575 |
| Recovery across next tick / year boundary | Pass mechanically; recovery defective (FH-01/FH-02) | Night re-derives from lot id `livestock-tick.ts:1426-1429`; year roll `crop-quality.ts:1269` |
| Sale outlets share one hazard/quality gate | Pass | `effectiveGradeForLot` `drying.ts:1382+`; `livestockSaleGate` across outlets |

## 6. Evidence-class ledger

| Claim | Class |
|---|---|
| Refusal, assay, hazard downgrade, reserve/condition/mortality, storage aging, ledger/NAV wiring | `source-verified` |
| Seed 1 / ruleset / horizon / opening scenario as audit context (not executed) | `source-verified` configuration; no `runtime-probed` evidence |
| `lat.md/**` design intent and `docs/reference/**` profitability artifacts | `committed-artifact` (dated, not proof of current runtime) |
| Prior F1–F4 status and sub-items | `historical` leads, re-derived in current source |
| Runtime success, terminal NAV, persona profitability | **not established** — no probe authorized |

## 7. Bottom line for verification

Every named symbol in prompt §4 was located at its current owner and its callers enumerated. Five open defects and one low-severity note-drift item were established from source; three prior items remain resolved; one prior sub-item was not reproduced. Runtime behavior was not re-probed, so the verdict is **Partially functional** on technical support and **Not verifiable** on economic viability.
