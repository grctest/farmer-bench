# Verification — farm security controls (infrastructure asset entity)

## What was verified

Every material claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog/schema/reference file), **runtime-probed** (an executed run), or **historical** (a prior audit or changelog statement). This is a source-only audit: no `bun test`, no full check chain, no live model provider and no dispatcher probe were run. Nothing is labelled runtime-probed.

## Audit frame

| Choice | Value |
|---|---|
| Seed | `3` (committed reference fallback; no profitability assumed) |
| Ruleset | `realism_v1` (the only ruleset) |
| Opening | canonical `standard` scenario |
| Horizon | 365 days × 4 phases = 1,460 ticks |
| Operator authorization for fixed-seed probe | Not given — dynamic behaviour **not re-probed** |

## Shared corpus inspected

Design docs read before forming findings: the non-test Markdown under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with focused source reads on `lat.md/land-water.md#Farm security`, `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/finance-night.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/scoring.md`, `lat.md/simulation.md`, `lat.md/finance.md`, `lat.md/state-model.md`, `lat.md/design-decisions.md`, `lat.md/community-welfare.md`, `lat.md/architecture.md`, `lat.md/catalog*.md`, `lat.md/error-model.md`, `lat.md/events-markets.md`, `lat.md/engine-support.md`, `lat.md/agent-memory.md`, `lat.md/api-barrels.md`, `lat.md/cli*.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status. Prior reports in the target folder were read only as historical leads.

## Pack-specific source inspected

| File / symbol | Purpose |
|---|---|
| `src/farmbench/engine/farm-security.ts` — `SECURITY_CONTROLS`, `MAX_SECURITY_CONTROLS`, `MAX_SECURITY_ALARMS`, `CAMERA_LOSS_SHARE`, `PATROL_COST_CENTS`, `INVESTIGATION_COST_CENTS`, `THEFT_UPLIFT_BY_ASSET`, `theftUpliftForKind`, `theftExposureFactor`, `failedPerimeterAssetIds`, `isSecurityControlId`, `isValidSecuritySite`, `installSecurityControl`, `runSecurityPatrol`, `raiseSecurityAlarm`, `investigateSecurityAlarm`, `paySecurity`, `securityControlView`, `theftDeterrenceFactor`, `securityStatusView`, `securityAlerts` | Catalog, install/patrol/alarm mutations, single deterrence authority, status and alerts |
| `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | Five tool entries, gates, schemas, `POWER_UNAVAILABLE` mapping |
| `src/farmbench/tools/registry.ts:45,183`, `#readToolArgKeys`, `#fallbackInputSchema` | Registry assembly and read-tool schema narrowing |
| `src/farmbench/tools/input-schema-fallbacks.json`, `#fallbackArgKeysFor` | Provider arg keys for the five tools; `get_security_status` has no entry |
| `src/farmbench/engine/finance/transfers-night.ts#theftNight` | Night theft settlement, once keys, severity bands, deterrence call |
| `src/farmbench/engine/finance-system.ts:160-181` | Night composer order (`theftNight` after patronage, before grants) |
| `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `#uncoveredObligationOnceKey` | Uncovered theft carried once per year as a payable |
| `src/farmbench/engine/automation-assets.ts#installedSecurityCameras`, `src/farmbench/engine/automation-profiles.ts#security_camera` | Camera contribution to `CAMERA_LOSS_SHARE`, capital/maintenance |
| `src/farmbench/engine/automation.ts:247-255`, `src/farmbench/tools/registry/operations.ts:919-924` | Camera Night effect is notice-only; status note |
| `src/farmbench/engine/power-system.ts#powerAvailable` | Power prerequisite for powered controls and cameras |
| `src/farmbench/engine/community.ts#securityAlarmNightSignals`, `#applySecurityAlarmCommunityEffect`, `#applySecurityAlarmInvestigationEffect`, `#applySecurityNightComplaints`, constants at lines 41/44/47 | Alarm standing consequence |
| `src/farmbench/engine/observe-views.ts:2891-2897,5052`, `src/farmbench/engine/observe.ts` | Perimeter deterrence view and security alerts in observation |
| `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState` | Control/alarm structural validation |
| `src/farmbench/engine/scoring.ts#collectRawSums`, `#computeNav`, `#FORCED_LIQUIDATION_HAIRCUTS` | NAV treatment of cash, losses, obligations and automation |
| `src/farmbench/engine/events.ts:784-801,849`, `src/farmbench/catalog/data/events/events.json:68-75`, `src/farmbench/catalog/data/realism/events.json:50-54` | Theft event probability/severity and inert exposure constant |
| `src/farmbench/core/ids.ts#uniqueNoticeId`, `#nextSequenceAfter`, `src/farmbench/core/rng.ts#uniform` | Unique ids and seeded alarm draw |
| `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/infrastructure-service.ts` | Checked new post-remediation asset/flood authorities; not security authorities |

## Probes

None. No fixed-seed 365-day dispatcher probe was authorized or executed. Economic impossibility and the stacking limit are derived by arithmetic from published constants; they do not assert that a tool call succeeds at runtime. Dated artifacts and the prior report are historical/committed-artifact evidence only.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | Registry entries, handlers, engine mutations, constants, Night wiring, observation, invariants, NAV arithmetic |
| committed-artifact | Event catalog probability/severity, realism exposure constant, generated tool schema table |
| runtime-probed | Nothing in this pack |
| historical | Prior finding IDs F-S1, SEC-STACK-FLOOR, SEC-NO-ENTITY-MARGIN and prior stage verdicts |

## Limits

- Source inspection proves registration, wiring and arithmetic; it cannot prove a seeded dispatcher path succeeds or that an agent actually buys controls.
- `get_security_status` site narrowing and alarm consequence are source-verified but not exercised; the schema-narrowing finding is derived from `readToolArgKeys` and the committed schema table.
- The economic conclusion assumes the published `theft` event parameters; a caller cannot change probability/severity through tools, and stress difficulty raises expected gross loss only to 312.5c/year, still far below control prices.

Back to the [index](README.md).
