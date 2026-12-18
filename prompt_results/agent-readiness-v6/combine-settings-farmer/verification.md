# Verification — combine-settings farmer

**Run record.** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks, 4 phases/day). No file under `src/`, `tests/`, catalogs, config or `lat.md/` was modified. No test, check chain, or live model provider was run.

## What was done

- Read the permitted design docs: all non-test `lat.md/*.md` files of relevance (focus: `crop-operations.md`, `machinery-labor.md`, `crops.md`, `weather.md`, `scheduler.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md/lat.md`, `provenance-integrity.md`), plus root `README.md` and `CHANGELOG.md`. Did not read `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`.
- Traced the dispatcher path: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState` (`tools/registry.ts`) → `validateToolArgs` (`runner/tool-validation.ts#252`) → `normalizeToolArgKeys` (`registry-types.ts#354`) → `invokeTool` (`runner/dispatcher.ts`) → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Located every named symbol from the prompt section 4 and its live callers, and checked success and rejection paths, duplicate registrations, schema parity, caller-controlled economics, units/safe integers, and persistence seams.

## Gate-by-gate result

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Orientation | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| 2 Machine readiness | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 3 Settings | Pass | Pass | Pass | **Partial** (CSF-02) | Pass | Pass | Pass |
| 4 Header and rocks | **Partial** (CSF-01: trap arg absent) | **Partial** (trap unreachable) | Pass | Pass | Pass | Pass | Pass |
| 5 Timing | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 6 Settlement | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 7 Profit | Pass | Pass | Pass | **Partial** (CSF-02) | Pass | Pass | **Partial** (economics not verifiable) |

A stage is "fully functional" only when all applicable gates pass. Hence Stages 1, 2, 5 and 6 are fully functional; 3 and 4 are partial; 7 is technical-partial / economic Not verifiable.

## Checks with concrete outcomes

- **Registry/schema ownership.** Exactly one registration for `harvest_field` (`field-work.ts#646`), `configure_machine` (`machinery-configure.ts#148`), `repair_machine` (`machinery-repair.ts#57`), `manage_shop` (`shop.ts#27`), `calibrate_equipment`/`refuel` (`machinery-logistics.ts#112,799`), `schedule_maintenance` (`machinery.ts#1612`) and the four reads (Stage 1). No duplicate `name:` in the registry. Exported `harvest_field` schema admits all five settings and aliases (`field-work.ts#654-679`), and `fallbackArgKeysFor`/`handlerArgSurfaceFor` classify them as honoured, so `validateToolArgs` does not reject them — V32-01 refuted.
- **Caller-trusted economics.** `settledLotPriceCents` treats lot value as a cost basis that can reduce but never exceed the engine quote (`market-sale-paths.ts#694-708`); caller grade/moisture/price keys are echoed/rejected (`tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `ECHOED_SOURCE_ARG_KEYS`); `cropQualityRefusal`/`saleRefusalFor` pay zero on refusal. No caller price mint.
- **Units/quantities.** `harvestToInventory` checks finite, non-negative, safe-integer quantity and cents (`harvest.ts#817-826,847-849,909-911`); oilseed price/test-weight conversion at `crop-completion-harvest.ts#1056-1071`. Combine-setting bounds enforced at creation (`registry-work-order-harvest.ts#82-149`), activation (`registry-work-order-activation.ts#946`), configure (`machinery-configure.ts#573-624`) and invariants (`invariants-foundation.ts#345-362,873-880`).
- **Double count.** `hasCombineLossApplied` stamp written by both whole-field (`crop-completion-harvest.ts#1433`) and zoned (`crop-zones.ts#1408`) lot creators, read at `machinery-system.ts#1570` — V32-02 verified.
- **Header mismatch reachability.** Refusal by default at `registry-work-order-harvest.ts#424-438`; stamp only on override (#503); priced at `harvest.ts#841` and #905-908; activation capability check (`machine-capability.ts#175-294`) does not re-reject crop scope, so the priced branch is live — V32-03 fixed.
- **Rocks.** Damage/downtime/ledger live (`harvest.ts#500-563`, `crop-completion-harvest.ts#553-569,1072-1088`); trap state unreachable (CSF-01) — exhaustive grep of `src/` found no setter.
- **Timing.** `workWindowGateForDispatch` revalidates at scheduler call sites #1821/#1923 with current events/tick; moisture loss and worker skill live at `crop-completion-harvest.ts#807,1379`.
- **Sale-outlet parity.** `settledLotPriceCents` is the shared pricing function for spot (`registry/markets.ts#807`, `markets-tool-sell-spot.ts#632`), coop/direct (`market-channels.ts#1204`), specialty (`markets-specialty.ts#1266`), logistics (`logistics.ts#1757`) and engine markets (`engine/markets.ts#874`). No applicable crop-sale outlet was found that settles from a caller-supplied price.
- **Durability.** NAV buckets include inventory lots and machine resale (`scoring.ts#771-781`); `assertStateInvariants`/`parsePersistedScore` and `SCORING_POLICY_HASH` bind state/score (`lat.md/provenance-integrity.md`).
- **Second cycle.** Structurally supported (settings reconfigurable, orders re-bookable, `autoResumeDecision` after repair), but no fixed-seed second-harvest run was authorized.

## What could not be verified (runtime-probed: none)

- No fixed-seed public-dispatcher probe was authorized, per the operator constraint. The prompt's optional fixed-seed dispatcher probe was **skipped**; runtime behavior was **not re-probed**. Availability/execution/effect findings rest on static file/symbol evidence and are labelled source-verified, not runtime-probed.
- No confirmation that a specific seed's machinery setup, field stoniness or weather actually triggers each branch in a real 365-day run. Committed artifacts (the reference year `docs/reference/scripted-year-baseline.json`, seeds `1`/`2`/`3`, ruleset `standard`, 365 days, `harvestedCropLots: 0`, all unprofitable) are dated evidence, not proof of today's source behavior and not persona evidence.
- Persona profitability and terminal NAV are therefore **Not verifiable**; generic reference profitability is explicitly not assumed. No live model provider was invoked.

## Evidence-class summary

- **source-verified** — all findings, gate checks and traces in this folder.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`; unit-test fixture `tests/unit/w2-harvest.test.ts#203` (historical lead only).
- **runtime-probed** — none.
- **historical** — prompt implementation notes V32-01/02/03 and C32-R1/R2 (re-derived from source, not trusted as current status); UX spec gap note (corroboration only).

## Reproducibility of this audit

All claims can be re-derived by reading the listed files/symbols at the current commit. To re-run, start at `TOOL_REGISTRY` (`tools/registry.ts`), follow `schemaWithExtraArgs` (`registry/schema-extras.ts`) and `validateToolArgs` (`runner/tool-validation.ts`), then the harvest creation/activation/completion chain (`registry-work-order-harvest.ts` → `registry-work-order-activation.ts` → `engine/crop-completion-harvest.ts`), the combine/header/rock helpers (`engine/harvest.ts`, `engine/machinery.ts`), the Night pass (`engine/machinery-system.ts`), and settlement (`engine/market-sale-paths.ts`, `engine/scoring.ts`). No runtime command is required to reproduce the source-level conclusions.
