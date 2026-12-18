# Verification — farm-security farmer

## Verdict and evidence summary

| Item | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — source-wired loop with FS-1, FS-4 and three lower-severity gaps; runtime not re-probed |
| Economic viability | **Not functional** — source-derived impossibility (no runtime claim) |
| Runtime probes | **None.** No fixed-seed dispatcher probe, no `bun test`, no full check chain, no live model provider |
| Static schema introspection | One `bun -e` import of `exportToolSchemas()` / `findTool()` to read advertised tool shapes; no state created or mutated. Labelled **source-verified (static)**, not runtime-probed |

## Evidence labels used

- **source-verified** — derived by reading current `src/farmbench` files and current design docs; includes source-derived arithmetic.
- **committed-artifact** — a checked-in dated artifact (`docs/reference/scripted-year-baseline.json`); dated evidence, not proof of today's runtime behavior.
- **runtime-probed** — none in this report.
- **historical** — prior audit notes (in-prompt post-remediation notes and `prompt_results/entity-readiness/infra/farm-security-controls/`), used only as leads.

## Seed / ruleset / opening scenario / horizon

- **Seed:** no seed exercised. No probe was run, so no seed is recorded for runtime evidence. The economic arithmetic is seed-independent; the committed reference artifact cited for context records seeds 1/2/3 (**committed-artifact**).
- **Ruleset:** `realism_v1` — the only ruleset, resolved unconditionally by `src/farmbench/engine/run-config.ts#resolveRunConfig` (**source-verified**).
- **Opening scenario:** default `createRun` opening state (`src/farmbench/engine/facade.ts#createRun`); no opening-state transform was applied (**source-verified**).
- **Horizon:** 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR`) (**source-verified**).

## Design docs read (intent)

All non-test Markdown directly under `lat.md/` was surveyed; the sections driving this audit were read in full: `land-water.md#Farm security`, `#Farm utilities`; `machinery-labor.md#Acquisition and auctions`, `#Machinery wear`, `#Inputs and upkeep`; `scheduler.md#Standing night automations`, `#Capital automation`; `enterprise-economics.md#Upkeep, insurance, and lending`; `finance.md#Ledger`, `#Night settlement`; `finance-night.md#Transfers and compliance`; `scoring.md#NAV and outcomes`, `#Optional NAV buckets and settlement posting`; `events-markets.md#Events`, `#Event magnitude and breadth`; `tool-catalog.md#Crop and animal expansion`, `#Observation and memory`, `#Info, compliance, and systems`; `tool-plumbing.md#System tool groups`; `validity-evidence.md#Coverage and methodology`; `lat.md` and `provenance-integrity.md` as current-map leads. Also read root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not read.

## Current source inspected (reality)

| Area | Symbols / files |
|---|---|
| Security engine | `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `#MAX_SECURITY_CONTROLS`, `#MAX_SECURITY_ALARMS`, `#CAMERA_LOSS_SHARE`, `#PATROL_COST_CENTS`, `#INVESTIGATION_COST_CENTS`, `#THEFT_UPLIFT_BY_ASSET`, `#theftUpliftForKind`, `#theftExposureFactor`, `#isValidSecuritySite`, `#installSecurityControl`, `#runSecurityPatrol`, `#raiseSecurityAlarm`, `#investigateSecurityAlarm`, `#paySecurity`, `#securityControlView`, `#theftDeterrenceFactor`, `#securityStatusView`, `#securityAlerts` |
| Power / cameras | `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`, `#installGenerator`, `#advancePowerNight`, `#lowGeneratorReserveAlert`; `src/farmbench/engine/automation-assets.ts#installedSecurityCameras`, `#buyAutomationAsset`, `#useAutomationAsset`, `#serviceAutomationAsset`, `#AUTOMATION_ASSET_EFFECTS`; `src/farmbench/engine/automation-profiles.ts#security_camera` |
| Night settlement | `src/farmbench/engine/finance/transfers-night.ts#theftNight`, `#patronageNight`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/events.ts#createEventSystem`, `#stagedEventNotices`, `#activeHazardCount`, `#compoundLossFactor`; `src/farmbench/catalog/data/events/events.json#theft`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Ledger / NAV / invariants | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`, `#accountBalanceCents`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#outstandingObligationsCents`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`; `src/farmbench/engine/infrastructure-service.ts#infrastructureServiceFactor`, `#infrastructureKindFactor`, `#INFRASTRUCTURE_SERVICE_DERATES` |
| Tool surface | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`, `#readToolArgKeys`, `#withRequiredArgs`; `src/farmbench/tools/registry-types.ts#stringArgAny`, `#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`; `src/farmbench/tools/input-schema-fallbacks.json` (per-tool keys); `src/farmbench/tools/tool-codes.ts` (result-code registration); `src/farmbench/runner/dispatcher.ts#invokeToolCore` boundary order; `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` and `perimeter` view; `src/farmbench/engine/observe-views.ts#alertFanIn`, `#projectAssetWatch`; `src/farmbench/engine/observe-alerts.ts` alert projections |
| Capacity side-consumer | `src/farmbench/engine/scheduler/capacity.ts#nightLightsForState` |

## Static schema export (source-verified, not a probe)

A single static import of `exportToolSchemas()` and `findTool()` was used to verify registration counts, domains, phases and advertised argument keys. Result:

| Tool | Exported | Domain | Phase | Advertised keys (abridged) |
|---|---|---|---|---|
| `install_security_control` | once | operations | M/A/E | `control_id`, `site`, `site_id`, `site_kind`, `action`, `verb`, `dry_run` |
| `run_security_patrol` | once | operations | M/A/E | `site`, `site_id`, `site_kind`, date keys, `action`, `verb`, `dry_run` |
| `raise_security_alarm` | once | operations | M/A/E | `event`, `eventId`, `severity`, `site`, `site_id`, `site_kind`, `action`, `verb`, `dry_run` |
| `investigate_security_alarm` | once | operations | M/A/E | `alarm_id`, `costCents`, `openBreaches`, `action`, `verb`, `dry_run` |
| `get_security_status` | once | operations | `*` | `days`, `fromDay`, `limit`, `toDay`, `yearIndex`, `zone_id`, `dry_run` — **no site key** |

This confirms FS-1/FS-2/FS-4 are not schema/registration defects and supports SEC-STATUS-SITE-SCHEMA. No dispatcher, `createSession`, `invokeTool`, tick or phase advance was used.

## Probes deliberately skipped

- Fixed-seed public-dispatcher probe: **skipped** (no explicit operator authorization). Runtime behavior was **not re-probed**; all loop claims rest on static file/symbol evidence.
- `bun test`, `npm test`, the full check chain and CI checks: **not run** (operator prohibition).
- Live model provider / LLM API: **not invoked**.
- Source, tests, catalogs, config and `lat.md/` docs: **not modified**. Only the ten markdown files in `prompt_results/agent-readiness-v6/farm-security-farmer/` were written.

## Limits

- Source-only auditing can establish a defect, an impossibility or a wiring gap; it **cannot** claim that a dispatcher path succeeds at runtime. Statements such as "install posts a balanced entry" mean the handler calls `postLedgerEntry`; they are not a claim that a seated session committed that state.
- The prior folder did not exist at the start of this run, so there is no in-folder historical report to diff. The "Resolved since prior audit" section relies on the in-prompt notes and the separate `entity-readiness/infra/farm-security-controls` pack, both **historical**.
- Economic arithmetic uses published constants and the current deterministic annual theft trigger. If a future change makes theft probabilistic or upgrades the catalog severity, FS-2 must be recomputed; even a high-severity theft at the floor does not cover the cheapest control, so the finding is robust to that specific change.
- Result-code registration was checked by reading `src/farmbench/tools/tool-codes.ts`; the codes emitted by the five handlers (`OK`, `UNKNOWN_PRODUCT`, `UNKNOWN_SITE`, `PRECONDITION_FAILED`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ID`, `ALREADY_CONTAINED`) are all registered. A full canonicalization run was not performed.

## Document index

- [README.md](README.md) — verdict, scope, evidence discipline, stage and finding index
- [01-orientation.md](01-orientation.md) — orientation stage
- [02-installation.md](02-installation.md) — installation stage
- [03-patrols.md](03-patrols.md) — patrols stage
- [04-alarms.md](04-alarms.md) — alarms stage
- [05-deterrence-math.md](05-deterrence-math.md) — deterrence math stage
- [06-losses.md](06-losses.md) — losses stage
- [07-profit-repeatability.md](07-profit-repeatability.md) — profit and repeatability stage
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios, resolved items
- [verification.md](verification.md) — this document
