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

---

## Post-remediation verification (2026-12-31)

All commands below were run against the current tree after implementing FS-1/FS-2/FS-4/FS-5/FS-6/FS-7/FS-8. Narrow, targeted commands only (no full suite, no golden/reference regeneration, no whole-repo typecheck/build).

| Command | Result |
|---|---|
| `bun /tmp/probe-ss.ts` (schema/validation probe) | `get_security_status` provider schema properties `["siteId","site_id","dry_run"]`; `validateToolArgs` accepts both `siteId` and `site_id` (ok: true) |
| `bun /tmp/probe-theft-event.ts` (seed `v6-theft-event-probe`) | theft day 299 event carries `siteId: "F-001"` and `compoundFactor: 1` after installing a lock at `F-001` |
| `bun /tmp/probe-theft-alarm.ts` | engine theft settlement raises alarm `ALARM-001-604495` at `yard`; notice reads `base 40000c × deterrence 1.00 = 40000c` |
| `bun /tmp/probe-security.ts` (seed `v6-farm-security-probe-1`) | theft day 271 at `yard`; deterrence 0.792 (lock 0.88 × patrol 0.9); loss 31,680c (base 40,000c); alarm raised, `alarmShare` 1.25; investigating restores factor 0.792; `assertStateInvariants` passes |
| `bun test tests/unit/engine/farm-security.test.ts` | 15 pass, 0 fail (includes 8 new v6 remediation regression tests) |
| `bun test tests/unit/entity-readiness/automation-security-camera.test.ts` | 16 pass, 0 fail (stale 6,250c expectation updated to 10,000c) |
| `bun test tests/unit/engine/enh-night-exactly-once.test.ts tests/unit/final-assets-infrastructure.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/effect-completeness.test.ts` | security camera theft test passes (stale 25,000 → 40,000 updated); 5 unrelated pre-existing failures in this file |
| `bun test tests/unit/backlog-r17-agent1.test.ts tests/unit/v6-domain-night.test.ts` | security status tests pass; 3 unrelated pre-existing failures |
| `bun test tests/unit/engine/v3-owned-fixes.test.ts` | catalogued theft test passes; 2 unrelated pre-existing lease failures |
| `bunx biome check <touched files>` | 0 errors; 1 pre-existing `noShadow` warning in `src/farmbench/engine/events.ts` |
| `bun run lat check` | exit 1 with 262 pre-existing repository errors; grep for `land-water\|finance-night` returned no errors in the edited files |

### New/updated tests

- `tests/unit/engine/farm-security.test.ts` — `v6 farm security remediation` suite:
  - `FS-1 an open alarm raises the site factor and investigation restores it`
  - `FS-1/FS-4 alarms and controls are scoped to the theft site`
  - `FS-4 theft targets an installed-control site deterministically`
  - `FS-2/FS-8 theft loss uses published exposure, magnitude and compound factor`
  - `FS-5 get_security_status declares siteId and site_id and narrows the view`
  - `FS-6 controls wear out over a season of nights`
  - `FS-7 expired controls are pruned so the cap can be reused`
  - `FS-2 status view publishes expected loss avoided and payback`
- `tests/unit/entity-readiness/automation-security-camera.test.ts` — SC-M7 expected loss updated to the exposure-based contract.
- `tests/unit/engine/effect-completeness.test.ts` — exposure-based theft loss expectation updated.

### Calibration

At `THEFT_EXPOSURE_CENTS = 80_000` and the low-severity magnitude midpoint 0.5, base loss is 40,000c per theft event. One-site avoided loss versus capital: lock 4,800c / 45,000c (≈9.4 yrs), GPS 8,800c / 120,000c (≈13.6 yrs), lighting 8,000c / 180,000c (≈22.5 yrs), alarm 11,200c / 260,000c (≈23.2 yrs), four-control stack 24,187c / 605,000c (≈25.0 yrs). The mechanic is live and the public `paybackYears` readout exposes the gap.
