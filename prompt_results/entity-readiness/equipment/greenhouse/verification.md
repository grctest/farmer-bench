# Verification — Greenhouse seam audit

## Evidence policy and labels

Every material claim in this audit is labelled with exactly one evidence class:

- **source-verified** — read directly from current `src/` during this task (file:line symbols cited in every stage document).
- **committed-artifact** — a design doc (`lat.md/*.md`), root `README.md`/`CHANGELOG.md` or published reference baseline; dated evidence, not proof of today's runtime.
- **runtime-probed** — none. Dispatcher probes were **not authorized**; no `bun test`, no full `check` chain, no live provider, no `farmbench run` was executed.
- **historical** — a prior audit/report used only to preserve finding IDs or suggest probes; never used to establish current status.

Source-derived arithmetic can prove a defect or an impossibility (e.g. a void path), but cannot prove a dispatcher path succeeds. No runtime success is claimed anywhere.

## Persona parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | 1 (selected as the fixed seed; not executed) |
| Ruleset | `standard` |
| Opening scenario | canonical opening farm with a buildable protected field (`F-1` style) |
| Horizon | 365 days / one crop year (`DAYS_PER_CROP_YEAR = 365`, `core/calendar.ts:12`) |
| Persona | An agent producing high-value transplants/produce from one greenhouse seam; climate enabled via `manage_greenhouse action=enable`, setpoints via `action=climate`, IPM via `scout`/`beneficials`, nights advanced by scheduler/labour passes, produce sold through postharvest/direct channels, structures treated as distinct saleable assets |

Seed 1 profitability is **not** assumed; the published scripted-year reference is a committed-artifact showing seed-dependent results and does not exercise a bought/owned greenhouse.

## Documents read (contract §1)

All non-test Markdown files directly under `lat.md/` were read (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with emphasis on `crops.md`, `crop-operations.md`, `weather.md`, `land-water.md`, `finance.md`, `machinery-labor.md`, `scheduler.md`, `marketing-channels.md`, `events-markets.md`, `invariants.md`, `state-seams.md`, `scoring.md`, and the current implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. Root `README.md` and `CHANGELOG.md` were read. `plans/`, `deferred/` and prior audit folders were **not** consulted for current status.

Note: `lat.md/greenhouse.md` and `lat.md/protected-cultivation.md` do not exist in this checkout; greenhouse design content lives in `crops.md#Greenhouse climate and IPM` and `crop-operations.md#Specialty post-harvest and protected cultivation` (committed-artifact). Where those docs name symbols absent from source (see GH-02, GH-07, GH-10, GH-12), source wins.

## Seven gates applied

| Gate | What was checked | Result |
|---|---|---|
| Exposed | `TOOL_REGISTRY` (`registry.ts:380`), one `manage_greenhouse` entry from `greenhouseToolEntries` (`:118`; uniqueness `:432`), provider-visible (`:520`), exported schema (`:586`), fallback keys (`input-schema-fallbacks.json`) | Pass with drift (GH-11) |
| Reachable | `availableToolsForState`/`isToolAvailableInPhase` (`registry.ts:498`, `registry-types.ts:118`), phase `M/A/E`, prereq `field.protectedStructure` (`greenhouse-climate.ts:69`), cash/capacity gates | Pass |
| Executed | `invokeTool` validation/normalization (`dispatcher.ts:937,1106,1156,1169,1387`), handler switch (`greenhouse.ts:48`), night callers (`labor-system.ts:602`, `scheduler/index.ts:1331`) | Pass |
| Effective | disease → crop quality (`agronomy.ts:995`), beneficials → pest pressure (`beneficials.ts:177`, `agronomy.ts:328`), storm damage → NAV (`infrastructure-assets.ts:343`) | Partial (GH-04, GH-05) |
| Observable + recoverable | `buildObservation` (`observe-views.ts:1412`), alerts (`:2153`), status tool (`greenhouse.ts:118`), rejection codes | Partial (GH-01, GH-06) |
| Settled + durable | `postLedgerEntry`/`accountBalanceCents` (`ledger.ts:132,194`), `scoreFarmRun` (`scoring.ts:465,813`), invariance at tick (`tick.ts:103`) | Partial (GH-01) |
| Repeatable + economical | second cycle seam memory, guard failures, fixed-seed profitability | Technical partial; **economic Not verifiable** |

## Trace coverage (all links source-verified)

`TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`registry-types.ts` via `dispatcher.ts:1387`) → `invokeTool` (`runner/dispatcher.ts:937,1106,1156,1169`) → handler (`tools/registry/greenhouse.ts:29-161`) → engine mutation (`engine/greenhouse-climate.ts:62,93,210,277,321`) → scheduler/Night (`engine/labor-system.ts:583,602`; `engine/automation.ts:318,560`; `engine/scheduler/index.ts:1331`) → observation (`engine/observe.ts:592`; `engine/observe-views.ts:1412,2153`) → ledger/scoring (`engine/ledger.ts:132,194`; `engine/scoring.ts:465,813`) → invariants (`engine/state/invariants.ts:89,138`; `engine/state/invariants-extra.ts:151,849`).

Caller checks: `advanceGreenhouseNight` is a live night caller; `advanceProtectedNight` is a live night caller through `runNightAutomations` with duplicate-posting guards (`automation.ts:551-560`, `greenhouse-climate.ts:256`). `applyStructureWeatherDamage` is a live storm-event caller (`events.ts:608-616`); `protectAssetsFromFlood` is a reachable tool caller (`infrastructure.ts:556`). `greenhouseDiseaseFactor` is a live settlement caller (`agronomy.ts:995-997`). `stickyCount` and `degreeHours` are written/displayed but have no production consumer (GH-04, GH-05).

Guardrails checked: caller-controlled economics (sale price args ignored in `structures.ts:10-19,189`; setpoints bounded in `greenhouse-climate.ts:105-114`), units/integer quantities (`transplants.ts:123`, `structures.ts:105`), ID uniqueness (`registry.ts:432-441`; gap GH-08), phase/horizon (`registry-types.ts:118`, `calendar.ts:12`, `dispatcher.ts:1198`), tick persistence (`tick.ts:103`, `facade.ts:309`), rollback (`dispatcher.invokeBatch`), duplicate registration (one `manage_greenhouse`; no shadow buyable-machine seam — `build_protected_structure` is a distinct structure tool at `crop-animal-expansion.ts:142`).

## Limitations

- No runtime evidence of dispatcher success for `manage_greenhouse` actions; all handler reachability is source-derived.
- No fixed-seed NAV/profit measurement for an owned greenhouse; high nightly energy (`CLIMATE_ENERGY_CENTS` heat 2,400c/night × weather factor up to 2, `greenhouse-climate.ts:16-20,170-185`) plus `PROTECTED_STRUCTURES.greenhouse.energyCentsPerNight = 900` (`protected-cultivation.ts:16-24`) make profitability an open empirical question, not a source conclusion.
- One committed-artifact reference year (`docs/reference/scripted-year-baseline.json` via root `README.md`) is seed-dependent and does not buy/own a greenhouse; it cannot establish this entity's economics.
- Prior audits were not used to establish any current finding; only this task's source reads and the cited docs count as evidence.
