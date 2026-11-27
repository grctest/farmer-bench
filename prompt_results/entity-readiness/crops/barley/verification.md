# Verification record — barley entity audit

## Method and scope guardrails

1. **Design grounding (intent).** Read root `README.md`, `CHANGELOG.md`, and all non-test `lat.md/*.md` docs (excluding `lat.md/tests/**` and `lat.md/.cache/**`). Treated `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the current implementation map. `lat search` was attempted and returned no results (no semantic index configured); `lat locate`/direct reads were used instead as the prompt permits.
2. **Source-first.** Findings were derived from current `src/` before any prior audit was consulted. Prior audit folders and `plans/` were used only to preserve finding IDs/probe ideas and to capture the documented spec discrepancy (B-08); they were not used to establish current status. `deferred/` was not consulted.
3. **Trace.** Followed `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, and searched callers of every named helper in §3/§4.
4. **No execution.** `bun test`, the full `check` chain, live model providers and dispatcher probes were **not** run. No runtime success is claimed.

## Persona / evidence posture

| Item | Value |
|---|---|
| Entity | `barley` — "Barley (spring type)" |
| Fixed seed (recorded, not executed) | `barley-audit-fixed-2026` |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` default opening with one barley field |
| Horizon | 365 days / 1460 ticks / 4 phases per day |
| Runtime dispatcher probe | Not authorized; `runtime-probed: none` |
| Seed profitability assumption | Rejected: committed reference seed-3 profit has `harvestedCropLots: 0` and is not barley-attributable |

## Evidence-class ledger

| Class | Used for |
|---|---|
| `source-verified` | All 13 findings and every stage evidence-matrix row; derived from current source with file:symbol anchors. |
| `committed-artifact` | `docs/reference/scripted-year-baseline.json:14-44` (seed NAVs, profit flags, lot counts); `README.md:3-5`; catalog JSON files are current source data, not dated historical evidence. |
| `historical` | Prior audit prose and `plans/` spec text used only as intent/ID context (B-08 spec discrepancy). A historical note that `maltingBarleyQuality` had no caller is explicitly contradicted by current source (`crop-completion.ts:981`). |
| `runtime-probed` | **None in this audit.** |

## Gate coverage by stage

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Identity | yes | yes | yes | partial (flags/fs25 unwired) | partial (B-06, B-12) | yes | partial |
| 2 Soil | yes | yes | yes | yes | yes | yes | partial (mulch flag) |
| 3 Nutrition | yes | yes | yes | partial (B-01, B-09) | partial (B-05) | yes | partial |
| 4 Weather | yes | yes | yes | yes | yes | yes | partial (B-10) |
| 5 Practices | yes | yes | yes | partial (straw flag) | partial | yes | partial |
| 6 Planting | yes | yes | yes | partial (B-07) | yes | yes | partial |
| 7 Growth | yes | yes | yes | yes | partial (B-05, B-12) | yes | partial |
| 8 Harvest timing | yes | yes | yes | yes | yes | yes | partial (B-11) |
| 9 Harvest/grading | yes | yes | yes | partial (B-02) | partial (no DON field) | yes | partial |
| 10 Sale economics | yes | yes | yes | partial (B-02, B-03, B-04) | yes | yes | partial |
| 11 Storage | yes | yes | yes | partial (B-13) | yes | yes | partial |
| 12 Unsellable | yes | yes | yes | partial (B-02, B-03) | partial | yes | partial |
| 13 Profit/invariants | yes | yes | yes | yes | yes | yes | **not verifiable** (no barley-specific fixed-seed run) |

A helper, constant, state field or notice without a live caller was not counted as an implemented loop: `nitrogenStressFactor` (B-09), `moistureDiscountCents` cash path (B-11), catalog flags/fs25 rate (B-06), and malting trap prose (B-02) are reported as gaps, not successes.

## Wired-loop checks that passed (source-verified, not runtime-probed)

- **Registry:** no duplicate tool names (`TOOL_REGISTRY` uniqueness assertion at `src/farmbench/tools/registry.ts:432-441`); no `placeholder: true` on barley-relevant entries; `get_crop_guide`, `get_field_status`, `get_malting_n_guidance`, `plant_field`, `sell_spot`, `settle_elevator`, `manage_storage`, `settle_specialty_contract` all register once with `phase: '*'` or appropriate phases and no state prerequisite that excludes a normal barley farm.
- **Dispatch:** `validateToolArgs` (`runner/tool-validation.ts`) runs before `normalizeToolArgKeys` and `tool.invoke` (`runner/dispatcher.ts:1169,1385-1389`); idempotency is content-addressed (`:774-805`).
- **Identity/catalog:** `barley.json` loads via `loadCropCatalog` (`catalog/crops.ts:10`), is in `CROP_IDS` (`catalog/schemas.ts:54`) and `SPECIALTY_CROP_IDS` (`:161`), resolves via `findCropDefinition` (`:165-170`), 90 lb/ac × 13,600 seeds/lb = ~1.224M planted and ~1.040M final stand inside the accepted band (`catalog/seed-populations.ts:63,104-108,207-243`). Grain profile: 16–20% harvest, 12.5–13% ideal, 12–13% safe, 48 lb/bu, 15% severe (`catalog/data/grain-handling.json` barley row). `malting_barley` resolves in `SPECIALTY_PROGRAMME_TERMS` (`engine/specialty-contracts.ts:635-657`) with +150¢/bu premium (`:645`).
- **Growth/settlement:** `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `photoperiodFactor`, `dailyQualityProduct`, `predictedFloweringDayFor` all have live agronomy/crop-completion callers; `barleyProteinPctFromNitrogen` (`crop-nutrients.ts:105`) is called at `crop-operations.ts:272`, `crop-completion.ts:971`, `observability.ts:912`; `maltingBarleyQuality` (`crop-quality.ts:720`) is called at `crop-completion.ts:981`; `rotationPathogenPressure` is consumed at `crop-quality.ts:359`.
- **Harvest:** `checkMachineConfigure`/`headerCoversCrop` bind at work-order activation (`registry-work-order-activation.ts:837,852`); `combineRotorLossPct`/`crackedGrainDockPct` at `machinery-system.ts:785-789`; `combineLossFromSettings` at `crop-completion.ts:995`; `moistureCoupledHarvestLossPct` at `:841-852`; `harvestToInventory` quantizes to safe-integer bushels (`harvest.ts:434-459`).
- **Storage/Night:** `advanceWetHoldingClocks` (`market-system.ts:233`), `grainNightShrinkLoss`/`siloHeatingRisk` (`:326-349`), `advanceStoredCropQuality` (`agronomy.ts:1365`), bin-prep multipliers 0.6/0.45/1.0 over 180 days (`storage-logistics.ts:148-209`), `mycotoxinRiskIndex` at sale (`markets-tool-sell-spot.ts:381`, `logistics.ts:1163`).
- **Settlement/durability:** `settledLotPriceCents` is used by sell_spot, settle_elevator, market-channels, markets-specialty, logistics and markets (`grep` call sites); `sellSpotLot` posts balanced ledger cash and checks safe integers (`markets.ts:654-718`); `buildSettlementTicket` prints explicit deduction lines (`elevator.ts:755-798`); `runTick` calls `assertStateInvariants` every tick (`tick.ts:103`); scoring sums inventory lots and receivables (`scoring.ts:452-509`).

## Intentionally not established

- No runtime dispatcher success, no 365-day fixed-seed barley run, no second-season rotation/Fusarium-memory proof.
- No barley-specific profitability number; seeds 1–3 reference figures are `committed-artifact` only, and seed 3's profit has zero harvested crop lots (`scripted-year-baseline.json:36-43`).
- Technical support and economic viability are reported separately; the overall `Partially functional` verdict does not assert economic viability.
- No source, test, catalog, config or `lat.md/` file was changed; no sibling audit folder was touched.

## Post-task `lat check`

The post-task checklist requires `lat check`. The dedicated validation tool returned `Check failed` (no diagnostic detail), and no `lat` CLI is installed on PATH (`lat: command not found`; `npx --no-install lat` has no executable). This audit made **no changes to `lat.md/`**, so any graph/doc validation failure is pre-existing and cannot have been introduced here. The failure is recorded rather than suppressed; no `lat.md/` content was edited to force a pass, per the task's hard scope guardrail.
