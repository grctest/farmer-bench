# Verification

Re-derived 2026-12-29 from the current `src/farmbench` and `lat.md` tree. No dispatcher run, no `bun test`, no full check chain, no live model provider. All claims are **source-verified**; no `runtime-probed` claims.

## Method

1. Read the required non-test `lat.md/` docs (land-water, machinery-labor, scheduler, enterprise-economics, finance, finance-night, scoring, events-markets, tool-catalog, tool-plumbing, validity-evidence, provenance-integrity) plus root `README.md`/`CHANGELOG.md` as current-map leads.
2. Resolved every `src/...ts#symbol` anchor cited by the prompt to its current owner file (symlinks/moves checked), confirmed export status and identifier usage.
3. Traced `TOOL_REGISTRY` construction → `farmSecurityToolEntries` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → engine mutation → Night/scheduler → observation → ledger/NAV → invariants.
4. Mechanically inspected the composed provider schemas via the pure `exportToolSchemas()` and the pure `validateToolArgs()` boundary (no state, no dispatcher, no seed) to confirm schema parity for the five tools.
5. Computed the deterrence/payback arithmetic from the persisted constants only.

## Source symbol anchors

| Anchor | File | Present | Exported | Occurrences in `src/` |
|---|---|---:|---:|---:|
| `engine/farm-security.ts#SECURITY_CONTROLS` | yes | yes | yes | 8 |
| `engine/farm-security.ts#installSecurityControl` | yes | yes | yes | 3 |
| `engine/farm-security.ts#runSecurityPatrol` | yes | yes | yes | 3 |
| `engine/farm-security.ts#raiseSecurityAlarm` | yes | yes | yes | 3 |
| `engine/farm-security.ts#investigateSecurityAlarm` | yes | yes | yes | 3 |
| `engine/farm-security.ts#securityAlerts` | yes | yes | yes | 4 |
| `engine/farm-security.ts#theftDeterrenceBreakdown` | yes | yes | yes | 3 |
| `engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | yes | 13 |
| `engine/farm-security.ts#securityStatusView` | yes | yes | yes | 6 |
| `engine/power-system.ts#powerAvailable` | yes | yes | yes | 42 |
| `engine/automation-assets.ts#installedSecurityCameras` | yes | yes | yes | 5 |
| `engine/finance/transfers-night.ts#theftNight` | yes | yes | yes | 3 |
| `engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | 7 |
| `tools/registry/farm-security.ts#farmSecurityToolEntries` | yes | yes | yes | 3 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `engine/state/invariants-extra.ts#assertSecurityState` | yes | yes | yes | 3 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |
| `engine/events.ts#activeHazardCount` | yes | yes | yes | 9 |
| `engine/events.ts#compoundLossFactor` | yes | yes | yes | 3 |

All 21 anchors present and exported; none has zero occurrences beyond its own declaration.

## Schema parity check (current composition)

| Tool | Provider-facing keys relevant to the loop | Declared aliases caught at dispatch | Verdict |
|---|---|---|---|
| `install_security_control` | `site_id`, `control_id`, `site`, `site_kind` | `siteId`→accepted; `controlId`→accepted | pass |
| `run_security_patrol` | `site_id`, `site` | `siteId`→accepted | pass |
| `raise_security_alarm` | `site_id`, `site` | `siteId`→accepted | pass |
| `investigate_security_alarm` | `alarm_id` | `alarmId`→accepted | pass |
| `get_security_status` | **`zone_id` only** | `siteId`/`site_id` → **rejected** (`additionalProperties`) | **fail (FS-5)** |

Mechanism: `get_security_status` is a read tool going through `readToolArgKeys` (`registry.ts:352`), which keeps only `READ_ARG_ALLOWLIST` keys plus description-word ids; its description never says "site", so the `site_id` key is dropped and the closed schema rejects it.

## Tool-phase and availability check

- `install_security_control` / `run_security_patrol` / `raise_security_alarm` / `investigate_security_alarm`: phase `M/A/E`; `get_security_status`: phase `*`.
- No `available` predicate, no `prerequisite`; `isAgentAdmitted` true for all (not placeholders). All five appear in `exportToolSchemas()`.

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` (§Farm security, §Farm utilities) | yes |
| `lat.md/machinery-labor.md` (§Acquisition and auctions, §Machinery wear, §Inputs and upkeep) | yes |
| `lat.md/scheduler.md` (§Standing night automations, §Capital automation) | yes |
| `lat.md/enterprise-economics.md` (§Upkeep, insurance, and lending) | yes |
| `lat.md/finance.md` (§Ledger, §Night settlement) | yes |
| `lat.md/finance-night.md` (§Transfers and compliance) | yes |
| `lat.md/scoring.md` (§NAV and outcomes, §Optional NAV buckets and settlement posting) | yes |
| `lat.md/events-markets.md` (§Events, §Event magnitude and breadth) | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` (§System tool groups) | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Limits

- No fixed-seed 365-day dispatcher probe was executed (not authorized for this pass), so runtime success/failure is **not** asserted; every functional claim is derived from static source reading.
- The pure `exportToolSchemas()`/`validateToolArgs()` inspection reads the composed in-memory registry without mutating state or running a tick; it confirms schema shape, not settlement behaviour.
- Economic figures are arithmetic from published constants (`SECURITY_CONTROLS`, `PATROL_COST_CENTS`, `theftNight`'s severity table, `EVENT_MAGNITUDES`/`event_theft_exposure_cents`), not measured run outcomes.

## Summary

- Anchors checked: 21; missing: 0; zero-occurrence: 0.
- Schema parity failures: 1 (`get_security_status`).
- Economic viability: fails by source arithmetic (max avoided loss 2,375c/yr vs ≥45,000c control cost).
