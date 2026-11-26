# Verification — Barn / machine shed

## Evidence posture

- **Recorded persona parameters (not played):** seed `farmbench` (source default via `src/farmbench/engine/system-seed.ts#systemSeed`); ruleset `standard`; opening `standard` canonical scenario (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); horizon 365 days / 1460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`, `DAYS_PER_CROP_YEAR`). These are recorded for reproducibility of the source reading, not evidence of a completed run.
- **Labels applied:** source-verified (current `src/` symbols and live callers), committed-artifact (root `README.md`, `CHANGELOG.md` dated publication claims), historical (no prior barn/shed audit existed), runtime-probed (none).
- **Not run:** `bun test`, the full `bun run check` chain, CLI/farmbench commands, live model providers, and any dispatcher probe. Dispatcher probes were not authorized, so all runtime behaviour is marked **not re-probed**; no runtime success is claimed.
- **Read-only contract:** source, tests, catalogs, config, `lat.md/`, `plans/`, `deferred/` and sibling audit folders were not modified. Only this output folder was written.

## Design-doc basis (read first, source-first after)

Read all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Current-map docs used: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. Domain intent came from `lat.md/environmental-systems.md`, `machinery-labor.md`, `land-water.md`, `livestock.md`, `livestock-systems.md`, `weather.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `marketing-channels.md`, `catalog.md`, `catalog-loaders.md`, `tool-domains.md`, `architecture.md`, `simulation.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `scoring.md`, `core-primitives.md`, `nutrient-herd-detail.md`, `engine-support.md`.

Prompt-named files that do not exist as path-named docs: `lat.md/infrastructure.md`, `lat.md/scenario.md` — their structure content is consolidated in `lat.md/land-water.md`, `lat.md/environmental-systems.md`, `lat.md/machinery-labor.md` and `lat.md/scoring.md`. The prompt-named `repairStructureToolEntries` is exported as `repairToolEntries` (`src/farmbench/tools/registry/machinery-repair.ts:29`). These are documentation-index discrepancies, not engine findings.

## Caller search performed (all source-verified)

| Helper / symbol | Live callers found | Consequence |
|---|---|---|
| `engine/infrastructure-assets.ts#applyStructureWeatherDamage:343` | `engine/events.ts:610` for all `STORM_DAMAGE_EVENT_IDS` | Live; 40% cap cannot be exceeded from a tool |
| `engine/infrastructure-assets.ts#applyFloodAssetExposure:466` | `engine/events.ts:631` at night under active flood + open incident | Live; 15% is per night and stacks (BMS-07) |
| `engine/infrastructure-assets.ts#protectAssetsFromFlood:432` | `tools/registry/infrastructure.ts:556` (`protect_flood_assets`) | Live; flag never expires (BMS-04) |
| `engine/infrastructure-assets.ts#FAILED_BARN_CAPACITY_LOSS_HEAD:300` | `tools/registry/housing.ts:265` via `failedInfrastructureCount(state,'barn')` | Live on infrastructure assets, not the opening barn structure (BMS-01) |
| `engine/infrastructure-assets.ts#failedStorageSpoilageFactor:306` | `engine/market-system.ts:308` | Only grain_bin/silo; shed contents unaffected (BMS-03) |
| `engine/infrastructure-assets.ts#advanceInfrastructureNight:641` | Night finance/system wiring | Emits `INFRASTRUCTURE_FAILED` for infrastructure assets only |
| `engine/machinery.ts#resaleValueAtCondition:266` | `engine/machinery.ts:310,611,622` (machines) | No structure sale caller (BMS-09) |
| `engine/machinery.ts#auctionRealisedGrossCents:1195` | `tools/registry/quotes.ts:431`, `tools/registry/machinery-auction.ts:180` | No structure sale caller (BMS-09) |
| `engine/machinery.ts#applyMachineWear:175`, `#breakdownHazard:201`, `#machineGrounded:401` | machinery work-order/night paths | Ignore `laidUp` (BMS-05) |
| `catalog/equipment.ts#parseEquipmentCatalog:164` | catalog bundle loader | Real implement ids exist, but no shed stores them (BMS-03) |
| `machine_shed` id (whole-tree) | only `engine/scenario.ts:70` | Dead asset id (BMS-03) |
| `engine/scoring.ts#structureNavBasisCents:259`, `#structureWriteDownCents:268` | `:466`, `:318`, `rawNavSums` | Structures count in NAV once; basis inflation distorts value (BMS-02) |
| `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495` | `noticeEnablingTool:1550` → notices | Storm/flood codes absent (BMS-10) |

## Registry / dispatch parity checks

- `TOOL_REGISTRY` built once from domain entry arrays (`tools/registry.ts:380-429`); duplicate name throws (`:432-441`). Single `name:` hit per `repair_structure`, `sell_structure`, `protect_flood_assets`, `lay_up_machine`, `get_structure_status` — no duplicate or shadow registrations.
- `providerVisibleTools` hides placeholders (`:520-522`); `exportToolSchemas` projects closed input schemas with `dry_run` injected only for dry-run domains (`:586-645`, domain set `:198-209`).
- `availableToolsForState` applies phase + `available`/`prerequisite` + livestock-only filters (`:498-517`); none of the structure tools declare a predicate, so reachability is phase-only.
- `validateToolArgs` (`runner/tool-validation.ts:39-71`) uses `tool.validationInputSchema ?? tool.inputSchema`; generated tools validate against the broad domain schema (`tools/registry.ts:411-427`), while providers see the closed fallback schema (`tools/input-schema-fallbacks.json`) — the source of BMS-11.
- `normalizeToolArgKeys` (`tools/registry-types.ts:276-299`) mirrors snake_case ids; `structure_id` is not in `TOOL_ARG_ALIASES:206-269`, but both structure handlers read it explicitly.
- `invokeTool` (`runner/dispatcher.ts:798`) validates (`:1169`) then invokes normalized args (`:1385-1389`); content-addressed idempotency (`:775-793`) prevents identical same-round replay. No duplicate same-tick repair claim can mint condition; different args legitimately apply successive gains up to full condition.

## Settlement / durability checks

- Ledger postings: repair (`tools/registry/machinery-repair.ts:370-387`), sale (`tools/registry/structures.ts:117-163`), lay-up (`tools/registry/machinery-logistics.ts:751-767`) each post once; `assertLedgerBalanced` (`engine/ledger.ts:214`) and hub invariants (`engine/state/invariants.ts:89`) guard cash/ledger agreement.
- NAV: `engine/scoring.ts#rawNavSums:465-468` sums `structureNavBasisCents`; `#environmentalQualityBreakdown:311-319` adds `structureWriteDownCents`; `#scoreFarmRun:813` and `#computeDetailedNav:1302` carry both bases.
- Tick/year persistence: `engine/tick.ts#runTick:80-149` runs systems then invariants; structures, `stormDamagePct`/`floodProtected` and machine `laidUp` flags are plain persisted fields and survive ticks and the year boundary (`engine/storage-logistics.ts:12-28`, `engine/state/land-state.ts:75-80`).

## Source-derived impossibilities (accepted as proof; not runtime claims)

- A 40% storm-damage cap is enforced in `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:358-367`), with severity clamped at `engine/events.ts:88-96`; no public tool supplies a structure-damage severity, so a caller cannot exceed 40% in one event.
- The opening barn at condition 70 with `resaleValueCents = 2,500,000` is inferred by damage math to a ~3.57M¢ full basis (`engine/infrastructure-assets.ts:382-387`). Combined with damaged-basis repair cost (`tools/registry/machinery-repair.ts:340-343`), a single full repair is a source-provable NAV mint (BMS-02).
- Flood exposure is a per-night 15% step (`engine/infrastructure-assets.ts:471-477`) with flood duration 12 ticks (`catalog/data/events/events.json`), so a 3-night flood can impose ~45% — the advertised 15% total is not a source-enforced ceiling.

## Committed-artifact evidence (dated, not proof of today's source)

- Root `README.md:3-5` publishes the 365-day reference result (seed 3 profitable, seeds 1–2 unprofitable) and flags `bun run reference:check` as the verifier; `CHANGELOG.md:5-9` records the v6 remediation and regeneration of that artifact.
- These artifacts contain no barn/shed-specific profit band. Neither generic reference profitability nor one seed establishes these structures' economic viability; the economic verdict is therefore **Not verifiable**.

## Consistency / final checks

- All twelve §3 stages have an evidence matrix and the full trace (tool+schema, registration/availability, handler, engine mutation, scheduler/Night caller, persisted state+invariants, observation/alert, ledger/NAV settlement, exact symbols with file:line, evidence class).
- Findings severity counts: Critical 2 (BMS-01, BMS-02), High 4 (BMS-03, BMS-04, BMS-05, BMS-06), Medium 4 (BMS-07, BMS-08, BMS-09, BMS-10), Low 3 (BMS-11, BMS-12, BMS-13). Each has an exact file/symbol fix and positive/negative regression scenarios in `findings-and-fixes.md`.
- Overall verdict: **Partially functional**. Technical support: **Partial** (identity/damage/observation/settlement wired; capacity, shed cover and protection economics are not). Economic result: **Not verifiable** (no probe; source shows exploitable repair pricing).
