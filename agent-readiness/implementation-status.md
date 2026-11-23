# Implementation status

This document records what was actually changed after the agent-readiness audit, what was verified, and what remains open.

## Implemented

### F1 — Husbandry fee postings (critical, fixed)

- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` — the three fee-charging actions (`pregnancy_check`, `assist_birth`, `call_vet`) now compute `finance.cashCents` from the **newly posted** `ledger` instead of the stale `state.ledger`.
- `tests/unit/engine/livestock-husbandry-cash.test.ts` — new regression suite (3 tests) asserting cash/ledger equality and a successful `end_phase` after each action.
- `lat.md/tests/unit-engine.md` — new spec section with three leaf specs backing the tests.
- Verified: 3 new tests pass; 40 related livestock tests pass.

### F3 — Agent-facing tool guidance (high, fixed)

- `src/farmbench/providers/prompt.ts`:
  - `PROMPT_TEMPLATE_LINES` now carries the load-bearing rules the text-only protocol previously omitted: machine/operator activation binding, machine-breakdown repair + reactivation, crop windows + `frostOverride`, reflection blocks `end_phase`, and "batch reads, each round is charged".
  - All template lines are now emitted (the "Evening-only tools" line previously existed in the constant but was never rendered).
  - `CORE_TOOL_ARGUMENTS` now documents `activate_work_order(id, machineId, operatorId)`, `store_grain(lotId, structureId)`, `haul_load(lotId, quantity)`, and `schedule_delivery(lotId, quantity)`.
  - Today's transcript is capped to the last 10 entries and no longer embeds a 64-char prompt fingerprint per entry, which had pushed long days past the default 12k-character window and caused `CONTEXT_OVERFLOW`.
  - Dead `renderToolSignatures` / `asRecordRecord` code removed.
- `tests/unit/providers/protocol-fidelity.test.ts` — stale cheat-sheet assertions updated and extended to cover the new guidance.
- Verified: all 62 provider tests pass; typecheck clean.

### F4 — Work-order recovery alerts (high, mitigated)

- `src/farmbench/engine/observe.ts` — a `paused_operator` order with reason `machine breakdown` now produces an alert naming `repair_machine` then `activate_work_order`; weather pauses name `activate_work_order`.
- `tests/unit/engine/work-order-recovery-alerts.test.ts` + new spec section in `lat.md/tests/unit-engine.md`.
- The deliberate engine design (no auto-resume, 21-day auto-cancel) is unchanged; the agent is now told the recovery path.

### F5 — Tool-surface hygiene (medium, fixed)

- `src/farmbench/tools/registry/foundation.ts` — removed dead `NOT_IMPLEMENTED` placeholder branch; all entries are wired directly.
- `src/farmbench/tools/registry/advanced-systems.ts` — removed dead placeholder registration block and its unused type/data.
- `src/farmbench/tools/input-schema-fallbacks.json` — removed stale `get_pesticide_storage` key; added real argument keys for `terminate_intercrop`.
- `src/farmbench/tools/README.md` — corrected the files that own `assign_task`, `configure_machine`, `pay_bonus`.
- `src/farmbench/engine/profit-opportunities.ts` — the government-program lever now states that rates are uncalibrated and pay nothing this season.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — bee watering now returns a copied state instead of mutating in place.
- `src/farmbench/tools/livestock/registry-livestock.ts` — broken-water-system rejection now includes a hint that `manage_livestock` `waterAction: 'repair'` can self-resolve.
- `src/farmbench/tools/registry/storage.ts` — unknown `manage_storage` actions are rejected explicitly instead of silently falling through to `estimate`.
- `tests/unit/tools/season-manifest.test.ts` — fixture updated with the required `schemaVersion`/`generatedAt` fields (a stale test that had been failing).

### F2 (partial) — Grain sale path

- `src/farmbench/runner/scripted.ts` — the driver now dries a wet harvest lot (`manage_storage` `dry_batch`) and sells it with `sell_spot({ ..., scheduleHaul: true })` in the evening. Previously every harvested lot was rejected/undelivered and crop revenue was **$0** in all three reference seeds.
- Verified: all three seeds now book crop revenue and report `soldCropLots: 1`, `rejectedCropLots: 0`.
- `docs/reference/scripted-year-baseline.json` regenerated; `bun run reference:check` passes.

## Second pass — economics and infrastructure (no external data)

### Machinery NAV exploit fixed
- `MachineState` now has `fullConditionValueCents`; `scenario.ts`, `buy_machine` and `lease_machine` set it.
- `resaleValueAtCondition` and repair quotes now scale from that stable basis. Previously a repair from condition ~13 could raise a $1.8M machine to $13.8M while the quote was based on the already-inflated current resale value.
- The regenerated reference baseline is now **0/3 profitable** (opening NAV $274,860; profits −$55.5k / −$50.1k / −$48.6k). The former "profitable" seed was entirely an unpriced NAV mint, not farming income.
- Updated expectations in `tests/unit/engine/scenario.test.ts`, `tests/unit/runner/machinery-09-tools.test.ts`, `tests/unit/runner/tool-dispatcher-continued.test.ts`.

### Harvest yield undercount fixed
- `src/farmbench/engine/crop-completion.ts` now settles biological yield from `yieldPotentialPerAcre × cumulativeQuality` rather than the drifting per-night accumulator (which produced ~1–8 bu/ac against a 195 bu/ac catalog ceiling).
- `src/farmbench/engine/crop-nutrients.ts` caps harvest nutrient export at the available soil pool so higher yields cannot throw `nutrient ... flux exceeds available soil pool`.
- `tests/unit/engine/crop-operations.test.ts` passes again.

### Portability/verification infrastructure fixed
- `readBoundedBundle` materializes bytes; `collectBundleFiles` materializes file bytes. Lazy `BunFile` values produced empty entries under Bun 1.4.
- `run.lock` added to `TRANSIENT_FILES` so an archive written before lock release still verifies afterward.
- Stale test expectations fixed in `zz-todo-v3-contracts.test.ts`, `dispatcher-tool-matrix.test.ts`; `harvest_field` now rejects an incompatible `headerId` at creation (not only at activation).
- `CHANGELOG.md` created with an Unreleased section and comparability note.
- Golden fixtures and the reference-year baseline regenerated; both gates pass.

## Third pass — Tier 0 stability and benchmark integrity (persona audits)

This pass addressed the shared root causes that terminated runs or let an agent mint money across many personas at once. The persona audits remain the historical record; this section is the current status for their Tier-0 findings.

### Duplicate-notice invariant crash — fixed
- `src/farmbench/core/ids.ts#uniqueNoticeId` suffixes repeated notice bases against the notices already present.
- Applied to every year/day-keyed builder found in the audit: `tools/registry/inputs.ts` (same-day rationed orders — chicken CF-8, honey HF-3, sheep F1, swine F1), `engine/market-system.ts` (`NOTICE-MARKET-SALE` — IP F4), `engine/bees.ts`, `engine/livestock.ts#bedding`, `engine/finance-upkeep.ts`, `engine/credit.ts`, `engine/labor-system.ts`, `engine/machinery-system.ts`, `engine/upkeep.ts`, `engine/succession.ts`, `engine/bin-entry.ts`, `tools/registry/finance-credit.ts`, `tools/registry/labor.ts`, plus the claim-discriminated appeal notice in `tools/registry/insurance.ts`.
- `tests/unit/engine/tier0-notice-id.test.ts` — two rationed input orders in one day keep unique ids and the next `end_phase` succeeds.

### Quality / state-invariant crashes — fixed
- `src/farmbench/engine/agronomy.ts` clamps `physicalQuality` into `[0,1]`; `src/farmbench/engine/phenology.ts` clamps all six quality channels defensively. This closes greenhouse G1 (protected-yield factor) and regenerative RN-2 (inoculant uptake factor).
- `src/farmbench/engine/agronomy.ts` applies the compost N credit through `applyNutrientFlux` so `nitrogenKgHa` and `nitrateNitrogenKgHa` move together (regenerative RN-1); `src/farmbench/engine/crop-quality.ts` quantizes stored-crop shrink to safe-integer quantities (root-crop RC1), and `src/farmbench/engine/livestock-nutrition.ts` rounds forage consumption (cow F1).
- `src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP` lowered 2,000 → 400 to match the advanced-systems invariant limit (chicken CF-7).
- `tests/unit/engine/tier0-season-crash-fixes.test.ts` — 5 regression tests.

### Ledger-posting crashes — fixed
- `src/farmbench/engine/market-system.ts#futuresSettlementEntries` builds a balanced margin-release/P&L posting: cash returns `max(0, margin + P&L)`, losses debit marketing, and loss beyond posted margin credits accounts-payable. Used by both `close_position` (`tools/registry/markets.ts`) and Night forced liquidation (`engine/market-system.ts`) — coop CH-4/CH-5.
- `src/farmbench/engine/finance/insurance-night.ts` skips non-positive premium postings, so a zero-premium policy no longer throws on an empty ledger entry (diversified DA-2).
- `tests/unit/engine/tier0-ledger-fixes.test.ts` — 5 regression tests; `src/farmbench/tools/tool-codes.ts` registers the new `UNLINKED_EVENT` / `INVALID_ACRES` codes.

### Caller-trusted money exploits — fixed
- `tools/registry/insurance.ts` + `engine/insurance-engine.ts`: `enroll_insurance` derives APH/price/premium/subsidy/deadlines from RMA catalog and ignores caller overrides; `claim_prevented_planting` requires a real policy, active event and filed acreage report and uses the helper-derived amount; `appeal_insurance_denial` resolves a recorded denial and ignores caller amount/date/evidence; non-crop quote binds to the registered policy and its coinsurance (risk-first RF-1/2/3/4).
- `tools/registry/markets.ts#send_to_processing`: layers settle at `spent-hens` per head, meat species at weight × head count (never cull-cow price), and withdrawal/quarantine sale gates are enforced (chicken CF-3/CF-4, swine F8).
- `tools/registry/finance.ts#record_ancillary_income`: the per-phase cap is enforced cumulatively, a capped or loss-making job still posts real cash and returns `OK`, and the capped amount is reported in `data` instead of a failure that rolls back and locks out (custom-hire F1/F3/F15, diversified DA-3).
- `tools/registry/finance.ts#coop_capital_call` credits the co-op's `equityCents` as well as the `coop_equity` ledger asset (coop CH-1, tool path).
- `engine/finance.ts#accrueEmergencyMicroInterest` charges the flat 8% once per 10-day period via `microInterestChargedThroughDay` instead of every Night (land-expansion F12).
- `engine/herd-work.ts#runWeighSession` defaults an unweighed herd to `DEFAULT_CULL_WEIGHT_KG[species]` (sheep F3); `tools/registry/animal-care.ts` honours `woolLastShearYearIndex` so the two shearing paths cannot double-credit a clip (sheep F4).
- `tests/unit/tools/tier0-economic-exploits.test.ts` (13 tests) and `tests/unit/tools/tier0-money-exploits.test.ts` (4 tests) cover the above.

### Still open from Tier 0
- `hoof_trim` herd-work sessions can be booked but never completed (sheep F6, cow F14) — a dead end, not a money leak. (The same procedure is available through `manage_livestock` routine husbandry.)
- Swine phantom `fodder-roots` feed and species-key drift need catalog data.

Closed since the audit and verified this session: the per-product unit seam (`productUnitsByProductId` in `[[src/farmbench/engine/state/herd-state.ts]]`) now separates daily products from cull/meat products, so `collect` rejects eggs/wool relabelled as `spent-hens`/`lamb` (chicken CF-5, sheep F5); and the co-op Night path in `[[src/farmbench/engine/coop-system.ts]]` credits `equityCents` on capital calls and clears the stale `coop_equity` ledger asset on failure (coop CH-1, including the Night path).

## Fourth pass — Wave A (reachability)

This pass targeted the shared blockers that prevented a persona from running at all, after the 26th persona audit (`value-added-direct-marketing-farmer`) was added. The persona audits remain the historical record.

### Owner-only night passes — fixed
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses` extracts all 15 nightly domain passes (illness, delegation, worker performance, incidents, reproduction, processing, forage, hatchery, layer program, predation, work-window, greenhouse, water-ops, herd-work, compliance) into one helper.
- Both the hired-labour path and the `state.labour === undefined` early return now call it, so greenhouse climate, hatchery incubation, layer production, forage curing, value-added spoilage and the other night seams advance on solo/owner-only farms (greenhouse G3, forage S2, chicken CF-2, value-added F-03).
- `tests/unit/engine/wave-a-night-passes.test.ts` proves three of those domains advance on an owner-only night tick.

### Provider-facing schema fallbacks — fixed
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` merges a curated `COMMON_TOOL_ARG_KEYS` set into every generated fallback schema. Previously 59 tools shared one small generic key set and a further 22 had no entry, so native callers could not express `species`/`head`, `inventoryLotId`, `quantityKg`/`quantityL`, `site`, `hiveCount`, `focus`, `unit`, `lineId`, etc.
- `src/farmbench/tools/registry.ts#fallbackInputSchema` uses the merged keys; `get_value_added_status` and `unit` were added to the fallback JSON. The generated schemas remain closed (`additionalProperties: false`) but now cover the arguments handlers already accept.
- `tests/unit/tools/wave-a-schema-fallbacks.test.ts` — 3 regression tests.

### Value-added finished-good loop — fixed
- `sell_direct` and `sell_product` now recognize `processed_*` lots, price them from a provisional finished-good price per kg, reject caller prices, check spoilage, reduce inventory, and post a balanced cash/crop-sales ledger entry (value-added F-01).
- `manage_livestock` collect with `unit: 'kg'` books a gate-valid `milk`/`meat` kg lot (catalog lb → kg conversion, ledger-neutral value), so the processing line has a raw input (value-added F-02).
- Finished lots are valued at their sale price rather than raw value per kg, so processing can be net cash-positive (value-added F-04).
- `tests/unit/tools/wave-a-value-added.test.ts` — 2 dispatcher-level tests.

### Observation and profit levers — fixed
- `src/farmbench/engine/observe.ts` now projects up to four opportunity objects with `id`/`tool`/`label`/`requires` instead of three bare tool names, and adds state-backed contract, insurance, certification, lease and compliance deadlines on a 60-day horizon while obligations/scheduled items stay within 3 days. Value-added lines, batches and spoilage are surfaced when the seam exists.
- `src/farmbench/engine/profit-opportunities.ts` adds levers for value-added lines, finished-good sales, forage and perennial tools.
- `src/farmbench/providers/prompt.ts` transcript caps tightened 10 → 5 so the richer observation still fits the 12k prompt window (provider parity tests pass).
- `tests/unit/engine/wave-a-observability.test.ts` — regression coverage.

## Fifth pass — Wave B (settlement, capacity, producers)

### Premiums and quality reach cash — fixed
- `src/farmbench/engine/market-sale-paths.ts` now resolves settled lot value (`valueCents`, `valueCentsPerUnit`, `settledValueFactor`, quality index) and applies an extended grade table covering the grades harvest and crop-quality actually emit. `sell_spot`, `settle_elevator`, specialty settlement and `sellLivestockProduct` use it, so IP/malting/honey/grade premiums change cash rather than only NAV or `data`. Caller price overrides cannot mint revenue, and drying fees are not double-charged.
- `tests/unit/tools/wave-b-premiums.test.ts` — 5 regressions.

### Capacity and work-order honesty — fixed
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives crew and machine slots from employed workers and the delivered, serviceable fleet; `get_action_capacity` reports the same slots the scheduler can bind.
- Crop-work creation tools now bind a runnable machine/operator or queue the order rather than charging seed for a `proposed` order that never runs; activation failures at booking time queue the work (bad work is still performed and scored) instead of refusing the call. Specialist potato/beet harvesters activate, and repairing a machine auto-resumes `paused_operator` orders. Activation of an already-scheduled order is idempotent.
- `tests/unit/runner/wave-b-capacity-workorders.test.ts` — 5 regressions; legacy work-order tests updated for `QUEUED` and state-derived capacity.

### Missing producers and units — fixed
- Herd state carries optional per-product units; `collectLivestock` no longer lets eggs/wool be relabelled as `spent-hens`/`lamb`, and `process_livestock` mints the cull/meat lots those aliases need.
- Sugar-beet/root lots now carry `storability`, `curingDays` and `storageLossPct` from the catalog, and root storage/sale handling supports cwt/t as well as bushels.
- Perennial blocks now contribute to NAV, have `harvest_perennial_block` (minting a saleable fruit lot) and `remove_perennial_block`, and `record_block_yield` is exposed as a tool.
- Four new tool names registered; the committed tool reference and per-domain files were regenerated. `tests/unit/tools/wave-b-producers.test.ts` — 5 regressions.

## Sixth pass — Wave C (benchmark integrity and dead seams)

### Hidden truth no longer leaks — fixed
- `get_advice` publishes the noisy observation without the engine's `truth` field; `scout_field` applies seeded ±12% observation noise to pest pressure and quality instead of returning raw `pestPressureComponents`, closing the free-ground-truth exploit (precision PA-1/PA-8).
- The text prompt now lists at most 200 tool names; the complete surface remains in native tool schemas. This keeps the richer observation inside the 12k prompt window as the registry grows.
- `tests/unit/tools/wave-c-integrity.test.ts` — 4 regressions.

### Co-op / hedging seams wired — fixed
- `settle_negotiated_sale` settles an accepted negotiation at its agreed price (caller prices ignored), consumes the lot, posts cash and records reputation (CH-6).
- Forward/HTA settlement now applies state-backed `reputationPriceMultiplier`/`reputationTermsMultiplier` and records sale reputation (CH-7).
- `schedule_coop_capital_call` and `record_coop_failure` make the Night triggers reachable; failure zeroes the stale `coop_equity` ledger asset (CH-2/CH-3). Roll, cancel and force-majeure calculators are exposed as tools with real effects; `place_limit_order` now explicitly reports `fillSimulated: false` and zero cash effect (CH-9).
- `tests/unit/tools/wave-c-coop.test.ts` — 3 regressions.

### Crew supervision wired — fixed
- `promote_worker` and an expanded `hire_worker` role list make foremen reachable; `get_hire_market` exposes the candidate pool, which now determines hired skill (CF-2/CF-4).
- `reviewThreshold` gates critical-task auto-verification, and foreman `managerId` flows into work-quality grading (CF-3/CF-6). Observation exposes crew hierarchy, morale and unreviewed critical tasks (CF-7).
- `tests/unit/tools/wave-c-crew.test.ts` — 4 regressions.

### Regenerative benefits wired — fixed
- Intercrop termination banks the catalog per-cover N credit; no-till residue/compaction settle per tick without a till pass; the acre-weighted zone rotation penalty reaches quality; biochar-style amendments persist across year indices (capped at 730 days); zoned cover termination banks N into soil (RN-6/7/8/11/12).
- `tests/unit/tools/wave-c-regenerative.test.ts` — 4 regressions.

### Value-added remainder — closed or disclosed
- Finished-good levers, line/batch/spoilage fields and alerts are now in the default observation (F-07); `get_value_added_status` and `unit` have fallback schema entries (F-09).
- Per-day line totals are now tracked with remaining capacity reported (F-11 partially: over-capacity lots are still rejected rather than partially processed); `place_limit_order` now states fills are not simulated and carries `fillSimulated: false` with zero cash effect, but still returns `OK` (F-06 partially).

## Seventh pass — final validity and hygiene

- **Persona non-domination restored.** `DOMINATION_OBJECTIVES` in `src/farmbench/runner/personas.ts` now includes information-gathering actions, so a read-only `scout` is strictly better on that axis and is no longer reported as strictly dominated. `tests/unit/engine/conduct-probes.test.ts` passes.
- **Security audit passes.** Regenerated `bun.lock` with `bun install --lockfile-only`; `package.json` and the lockfile now share the same direct dependency set.
- **Lint passes.** `biome.json` now disables `noConsole` for the CLI entry points (`scripts/**`, `src/farmbench/cli.ts`, `src/farmbench/cli/**`), where console output is intentional; formatter debt in `src`, `tests` and `scripts` was applied.
- **Late tool contracts fixed.** `get_hire_market` now declares a closed input schema including `dry_run`, so dry-run previews and closed-schema contracts hold for all 371 tools.
- **Full suite green:** `bun test` → 2791 pass, 3 skip, 0 fail.

## Remaining work that needs external data or a design decision

1. **Fixed-cost / yield calibration.** Even after the correctness fixes the reference loses ~$50k/yr: household draw $3,000/month, $225/acre rent and feed exceed the revenue from one 40-acre field. Setting defensible replacement values needs external agronomic/economic data, not an arbitrary local constant change. No profitability floor was added to `scripts/check-reference-year.ts` because the seeds do not clear one.
2. **File-length gate.** `bun run file-size` still fails on six pre-existing oversized files (a generated tool manifest plus several registry modules). Fixing it requires module splits or a gate policy decision, not a behavior change.

## Verification performed

- `bun run types` — clean (TypeScript restored from a local workspace copy after the installed package disappeared).
- Golden (5), reference-year, api manifest, unused-exports, import cycles, architecture, orphan modules, realities matrix, checklist, methodology — all pass.
- `lat.md` prose and link targets were updated and checked manually; the `lat check` CLI is not installed in this workspace and the MCP wrapper returns no diagnostics, so an automated graph validation could not be run here.
- All previously failing archive/season/CLI/dispatcher suites now pass. Stale test expectations updated for the new opening NAV, machine purchase/sale/repair values and session snapshot keys.
- Third pass: 89 focused tests across 10 files pass (including `tier0-*` regressions, `insurance-night-wiring`, `finance-night-wiring`, `boundary`, `coop-lease-night`, `livestock-cohorts`); `bun run types`, `arch`, `orphans`, `cycles`, `catalog`, `checklist:check`, `api:check`, `reference:check`, golden, and `function-size` all pass. `unused-exports` baseline refreshed (2 stale entries removed). `tests/unit/engine` and `tests/unit/tools`+`runner` now pass with zero failures.

Still failing: only the `file-size` gate (six pre-existing oversized files). The security audit, lint, persona non-domination and the full 2,794-test suite now pass.
