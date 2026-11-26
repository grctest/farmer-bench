# Verification — `combine_class7` audit

This file records contract coverage, the evidence-label ledger, the seven-gate summary, and the work explicitly not performed. Runtime behavior was **not re-probed**; no dispatcher probe was authorized. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. This audit produced **no `runtime-probed` claims**.

## Contract coverage (prompt §1–4)

| Requirement | How it was met |
|---|---|
| Read only the allowed design docs | Read all focused `lat.md/*.md` docs that exist for this entity (e.g. `machinery-labor.md`, `catalog-domains.md`, `catalog-loaders.md`, `catalog.md`, `crop-operations.md` intent, `finance.md`, `finance-night.md`, `scoring.md`, `weather.md`, `land-water.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `remediation-state.md`, `code-quality-improvements.md`, `agent-readiness.md`), plus root `README.md` and `CHANGELOG.md`. Excluded `lat.md/tests/**` and `lat.md/.cache/**`. |
| Current map | Used `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the map. Did not read `plans/` or `deferred/` for status. |
| SOURCE-FIRST | Findings were derived from current `src/farmbench/**` before any prior-audit folder was consulted. Prior `agent-readiness*/`, `code-quality*/`, sales/environmental folders were not used for status; the sibling `utility-tractor-75` folder was read only for output-format conventions. |
| Persona recorded | Seed `7` (illustrative arithmetic only), ruleset `standard`, canonical opening (`CANONICAL_OPENING_ID = 'standard'`, `engine/state/opening-scenarios.ts:23`), 365-day / 1460-tick horizon; second season considered in stage 12. |
| No forbidden commands | Did not run `bun test`, the full `bun run check` chain, or any live provider. No dispatcher probe executed. |
| Labels applied | Every material claim in the stage docs is labelled; source-derived arithmetic is marked `source-verified` and does not assert runtime success. |
| Exact source symbols | All traces cite `file:line` symbols under `src/farmbench/`; see each stage's evidence matrix. |
| Seven gates applied | See gate summary below. Helpers/constants/notices without live callers are called out as non-loops (`CC7-001`, `CC7-002`, `CC7-007`, `CC7-009`, `CC7-010`). |
| One verdict + split results | Overall **Partially functional**; technical **Partially functional**; economic **Not verifiable**. |
| Findings ranked | 3 High / 4 Medium / 4 Low / 0 Critical, each with exact fix and positive+negative regression scenarios. |

## Evidence-label ledger

| Label | Where used | Meaning in this audit |
|---|---|---|
| `source-verified` | All stage matrices, findings, traces | Read directly from current `src/farmbench/**` source at the cited `file:line`; arithmetic from constants is source-derived, not a runtime result. |
| `committed-artifact` | Stage 6 observation prose (`lat.md/tools.md:24`); stage 12 published whole-farm baseline (`README.md:3-5`, `docs/reference/scripted-year-baseline.json` referenced there) | Dated committed evidence; not proof that today's source behaves identically and not a combine-only P&L. |
| `runtime-probed` | **None** | No dispatcher run or probe was executed; the contract forbids asserting runtime success from source-only. |
| `historical` | **None** | No prior audit folder was consulted for status. |

## Gate-by-gate summary (seven gates, all 12 stages)

| Gate | Result for the combine | Decisive evidence |
|---|---|---|
| **Exposed** | Pass except grain-tank/unload and schema parity | One registry entry per tool (`tools/registry.ts:380-441`, uniqueness `:432-441`), provider-visible `:520-522`, closed schemas via `exportToolSchemas:586-644`; `unload_grain` absent (`CC7-002`), `lay_up_machine` omits `machine_id` (`CC7-008`). |
| **Reachable** | Pass except grain-tank/unload | No machinery `available`/`prerequisite` in `availableToolsForState:498-517`; `hire_contractor` gated by `externalLaborAllowed:510-512`; grounding/delivery/crop-scope gates in `machine-capability.ts:68-219`; starting combine condition 60 > `GROUNDED_CONDITION=40`. |
| **Executed** | Pass except CC7-002 | Dispatcher validation `runner/tool-validation.ts:39-71`, alias mirroring `registry-types.ts:276-304`, handler call `dispatcher.ts:1385-1389`; work orders bind via `registry-work-order-activation.ts`; Night passes in `machinery-system.ts:301-314`. |
| **Effective** | Partial | Wear/fuel/breakdown/repair/lay-up/auction all mutate intended variables; settings/calibration loss dead (`CC7-001`), dockage dead (`CC7-007`), mismatch loss disclosure-only (`CC7-009`), cold-start readout inverted (`CC7-003`). |
| **Observable and recoverable** | Partial | Status, notices and enabling tools present; `FUEL_RESERVE_LOW` via notices and status, but observation panel stale (`CC7-010`), `COMBINE_SETTINGS_LOSS` never emitted (`CC7-001`), grain-tank-full unobservable (`CC7-002`). Rejections are non-destructive and name enabling tools. |
| **Settled and durable** | Partial | Single ledger posting per economic event, invariants per tick (`engine/tick.ts:102-104`), NAV includes machinery (`scoring.ts:461-462,549,571`); fuel double-cash (`CC7-004`), used/acquisition and cold NAV basis drift (`CC7-005`, `CC7-006`). |
| **Repeatable and economical** | Technical partial / economic not verifiable | Guard paths fail safely at source level; 365-day horizon guard `dispatcher.ts:1196-1223`; no runtime terminal-state run executed; published whole-farm profitability is not combine-only evidence. |

## Trace spine verified (prompt §4)

`TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools:520` / `exportToolSchemas:586` → `availableToolsForState:498` → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeTool` (`runner/dispatcher.ts:798`, handler call `:1385`) → handlers (`tools/registry/machinery*.ts`, `registry-work-order-*.ts`) → engine mutation (`engine/machinery.ts`, `engine/machinery-system.ts`, `engine/crop-completion.ts`, `engine/equipment-acquisition.ts`) → scheduler/Night (`engine/tick.ts:26-43`, `engine/scheduler/index.ts`, `engine/machinery-system.ts:301-314`) → observation (`engine/observe.ts`, `engine/observe-views.ts:1191-1216`) → ledger/NAV/scoring (`engine/effects.ts`, `engine/ledger.ts:132`, `engine/scoring.ts:461,813`) → invariants (`engine/state/invariants.ts:89,789,896`, `invariants-extra.ts:644`).

Caller/rollback/duplicate/economics checks: no duplicate tool registrations; no caller-controlled price in buy/sell/auction/repair/refuel; integer cents and bushels via `assertSafeInteger`/`Number.isSafeInteger`; IDs minted with `nextSequenceNumber`/`uniqueNoticeId` and uniqueness asserted; phase locks enforced via `isToolAvailableInPhase` and horizon guard; persistence across a tick via `runTick`'s per-phase invariant assertion.

## Explicitly not run / out of scope

- No `bun test`, no `bun run check`, no `lat check` chain (per prompt §2; the post-task generic checklist was overridden by the audit's HARD constraints).
- No dispatcher invocation, no fixed-seed probe, no provider call, no CLI run — runtime success is never claimed.
- No modification to source, tests, catalogs, config, `lat.md/`, or sibling `entity-readiness/` folders.
- `plans/`, `deferred/`, prior audit folders, and live web/network were not consulted.

## Result

**Overall: Partially functional.** Technical support: **Partially functional**. Economic viability: **Not verifiable** from a source-only audit. Findings: **0 Critical, 3 High, 4 Medium, 4 Low**.
