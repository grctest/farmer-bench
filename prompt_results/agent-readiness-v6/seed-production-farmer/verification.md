# Verification — seed-production farmer (v6 re-run)

## 1. What was and was not executed

| Activity | Status |
|---|---|
| Read design docs (`lat.md/*.md` non-test, `README.md`, `CHANGELOG.md`) | Done — implementation map (`lat.md/lat.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`) plus focused sections and all cited docs |
| Source reads and symbol/caller greps over `src/farmbench` | Done |
| Fixed-seed dispatcher probe | **Skipped** — optional only with explicit operator authorization; none given. Runtime behavior **not re-probed** |
| `bun test` / check chain / CI / any test harness | **Skipped** — operator forbids tests |
| Live model provider / LLM API | **Skipped** — not invoked |
| Source/test/catalog/config/`lat.md` modifications | None — report markdown only |
| Prior reports consulted | None used to establish current status; no target-folder prior report existed |

Evidence classes used throughout: **source-verified** (current file/symbol read), **committed-artifact** (dated file such as `docs/reference/scripted-year-baseline.json`), **historical** (prior-audit statements in the prompt, treated as leads only), **runtime-probed** (none — explicitly absent).

## 2. Implementation-map and doc cross-check

- `lat.md/lat.md` — knowledge-graph index; current implementation map confirmed as `lat.md/lat.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`. `plans/`, `deferred/` not used for status.
- `lat.md/compliance-trade.md#Finance, certification and program authority` + `#Specialty contracts and identity preservation` — documents the 50 m isolation, 2% off-type, 40c/bu discount, 20% refuge and 50,000c saved-seed fine; source confirmed (SP-02/06/07 qualify the reachability of these claims).
- `lat.md/marketing-channels.md#Specialty contracts` — IP premium cap 500c/bu, cleanout state-derived, isolation 50 m, off-type 2%; reflected in `markets-specialty.ts`.
- `lat.md/enterprise-economics.md#Varieties and soil grading` — rankVarieties/variety authority; `seedLotPlantingEligibility` in `varieties.ts` confirmed.
- `lat.md/validity-evidence.md#Coverage and methodology` — methodology/metamorphic/exploit checks; the committed scripted-year baseline reports all sampled seeds unprofitable and has no seed lane.
- `lat.md/runner-scripts.md#Stress packs and scenario families` — scenario families are configuration axes; no certified-seed family exists (`SCENARIOS`/`SCENARIO_FAMILIES` confirmed).
- `README.md` — 365-day/4-phase/1,460-tick single-realism-mode framing matches `clock.ts`/`calendar.ts`.
- `CHANGELOG.md` — historical: `relicense_seed` added (line ~181/183), harvest identity/source fixes (line ~139). Treated as `historical`, not current proof.

## 3. §4 re-derivation: registry → dispatcher → handler → engine → settlement → invariants

| Step | Verified current symbol | Result |
|---|---|---|
| Registry superset / duplicate guard | `tools/registry.ts#TOOL_BY_NAME` 908–913 (throws on duplicate); `#TOOL_REGISTRY` | source-verified — one entry per tool name |
| Provider visibility / schema export | `tools/registry.ts#providerVisibleTools` 968–970; `#exportToolSchemas` 1157–1217 (closed schemas) | source-verified — all seed-relevant tools admitted and schema-exported |
| State/phase availability | `tools/registry.ts#availableToolsForState` 1054–1078; `toolsForPhase` 1037–1039 | source-verified — `order_input`/`plant_field`/`activate_work_order`/`relicense_seed`/`sample_lot`/`record_isolation`/`settle_specialty_contract` reachable M/A/E or `'*'` |
| Dispatch validation / normalization | `runner/tool-validation.ts#validateToolArgs`; `registry-types.ts#normalizeToolArgKeys` mirrors snake_case into camelCase; `runner/dispatcher.ts#invokeToolCore` guard order | source-verified (per `lat.md/tools.md#Dispatcher sessions`) |
| Dispatcher commit semantics | `dispatcher.ts` 1608–1641 — `result.state` committed regardless of `result.code`, after invariant checks | source-verified — this is why rejection-carrying fines persist (SP-01) |
| Named helper callers | `plantingBlocked`: activation 637 + settlement 836 only. `seedSkuGateMet`: planting 1319 + activation 673 only. `isApprovedSeedSku`: `seedSkuGateMet` 630 + `refugeRequirementForSeedProduct` 1194. `IP_ISOLATION_REQUIRED_M`: `record_isolation` 733 + `deriveIdentityRecord` 335. `REFUGE_REQUIRED_PCT`: `refugeComplianceMet` default 414 + mirror literal 1158. `SAVED_TRAIT_SEED_FINE_CENTS`: `stewardshipAudit` 403. `postStewardshipFine`: planting 1165 + activation 659. `relicense_seed`: registry 516, referenced by `varieties.ts#seedLotPlantingEligibility` enablingTool 347. | source-verified — no orphan helpers; each named helper has a live caller |
| Engine mutation | `harvest.ts#harvestToInventory` 912–947; `input-market.ts#mintOrderedSeedLot` 539–593; `emergency-response.ts#applyPlaybookAssetEffect` 191–217; `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Scheduler / Night | `crop-completion.ts`/`crop-zone-commit.ts` consume `effectData.seedLotId` for establishment; `market-system.ts` settles sales; no Night system conditions seed lots | source-verified |
| Observation | `observe.ts#get_inventory` 418–445; `buildObservation` work-order/alert hints; `_elysia` seed desk is UI-only | source-verified |
| Ledger / NAV | `ledger.ts#postLedgerEntry` 150–189 (optional onceKey); `scoring.ts#computeNav` folds cash/inventory | source-verified |
| Invariants | `invariants-foundation.ts` 140–165, 812; night-close gate via `facade.ts#endPhase` / `tick.ts#runTick` | source-verified |

## 4. Stage claim disposition (source arithmetic, not runtime)

- A seed crop cannot become a certified sale lot: the only `seedLot` writers are an input purchase and an emergency replant; harvest emits `productId = cropId` with no `seedLot`. **source-verified impossibility of a certified-seed sale path**, independent of any runtime probe.
- A saved-seed lot can be minted with `traitLicensed:true` by caller flags, so the 50,000c fine can be skipped; conversely, when `traitLicensed:false`, the fine can be charged more than once because no once key is passed and the dispatcher commits the fined state. **source-verified**.
- Seed SKU approval is skipped when no signed contract supplies a programme id because `seedSkuGateMet(undefined, …)` returns `true` and both callers gate on `programmeId !== undefined`. **source-verified**.
- Isolation can be forged: `record_isolation` is the sole writer of `isolationDistanceM` and takes the value from the caller. **source-verified**.
- Refuge is published but never gates: no programme declares a refuge document, so `refugeRequirementForSeedProduct` is always `undefined` and `refugeOrderGate` always returns `OK`. **source-verified**.
- No fixed-seed 365-day seed-production run can be claimed to reach a profitable terminal state: there is no sale path and no driver/scenario for it. **source-verified**; the committed baseline is `committed-artifact` and shows all sampled seeds unprofitable.

## 5. Limitations

- Static evidence cannot prove that a dispatcher path succeeds; it can prove an impossibility (e.g., harvest has no seed-lot writer, no registered seed-sale tool) and identify caller-trusted values. No such proof was converted into a runtime claim.
- UI seed-desk code (`src/_astro`, `src/_elysia`) is out of the agent tool surface and was used only to confirm that the `licensingReceipt` string has no gate consumer.
- Test files were not used to establish current behavior; they appear only as corroborating leads where a symbol is referenced (e.g., `tests/unit/tool-schema-parity.test.ts` named in `lat.md/tools.md`).
