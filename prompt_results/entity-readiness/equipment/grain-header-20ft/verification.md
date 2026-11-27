# Verification record — grain_header_20ft

## Method (source-first)

1. Read all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. Current implementation map taken from `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md`. `plans/` and `deferred/` were not used for status.
2. Formed findings from current `src/` first: catalog JSON → `parseEquipmentCatalog` → `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Searched for callers of every named helper (`headerCoversCrop`, `checkMachineConfigure`, `HEADER_SWITCH_HOURS`, `combineLossFromSettings`, `applyCombineLoss`, `headerMismatchOutcome`, `applyMachineWear`, `breakdownHazard`, `machineGrounded`, `machineFuelBurnL`, `repairDowntimeDays`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `applyStructureWeatherDamage`, `protectAssetsFromFlood`, `storageCapacityAvailable`, `binEntryAllowed`, `advanceWetHoldingClocks`, `combineSettingsInBounds`, `repairStructureToolEntries`). Duplicate registrations, schema parity, caller-controlled economics, units/integers, ID uniqueness, phase/horizon and tick persistence were checked.
4. Prior audits were not consulted for status; no `agent-readiness*/`, `code-quality*/`, sales or environmental folder determined any verdict.

## Executed / not executed

| Check | Status |
|---|---|
| Direct reads of `src/` symbols and catalog JSON | Executed |
| Static caller/duplicate/schema/units/invariant searches | Executed |
| Source arithmetic (lead-time window, resale factor) | Executed (source-derived; not a runtime claim) |
| `bun test` / full `check` chain | **Not run** (explicitly out of scope) |
| `createRun` → `createSession` → `invokeTool` dispatcher probe | **Not authorized / not run** — all runtime outcomes marked `runtime: not re-probed` |
| Live model provider | **Not run** |
| `lat.md/`, source, tests, catalogs, config | **Not modified** |
| Sibling `entity-readiness/**` folders | **Not touched** |

## Evidence-class ledger

| Class | Used for |
|---|---|
| `source-verified` | All findings F-01…F-11, all symbol/line traces, caller/absence claims, gate verdicts. |
| `committed-artifact` | `catalog/data/equipment.json` values (id, name, kind/mount, width, crop scope, three prices, lead-time, starting-fleet condition/resale); `docs/reference/scripted-year-baseline.json` seeds 1–3 and profit flags; README/CHANGELOG claims. Dated evidence, not proof of today's runtime. |
| `runtime-probed` | None. No tool path, sale, repair or season was executed. |
| `historical` | Prior audit IDs/probes only; not used to establish current status. |

## Gate application (7 gates)

Applied per stage 3: Exposed, Reachable, Executed, Effective, Observable+recoverable, Settled+durable, Repeatable+economical. A helper, constant, state field or notice with no live caller was **not** counted as an implemented loop (e.g. `switchHours`, `combineSettingsInBounds`, the `headerMismatch` priced branch, storm/cold header damage). No runtime success is claimed from source-only evidence.

## Verdict summary

- Overall **Partially functional**.
- Technical support: Partial — live mutation/settlement for acquisition, wear, repair, sale and most guards; dead or uncharged header-specific mechanics in F-02/F-03/F-04/F-05/F-08.
- Economic viability: **Not verifiable** from source-only; published 800000¢ opening resale disagrees with persisted 288000¢ (F-01).
- Findings: Critical 0 · High 5 · Medium 6 · Low 2.

## Persona parameters recorded (no runtime evidence)

Seed: none executed. Ruleset: `standard`. Opening: `standard` (`CANONICAL_OPENING_ID`). Horizon: 365 days / 4 phases / 1460 ticks. Header: catalog condition 60, 6.1 m mount `combine`, six-crop scope; opening resale 288000¢ by source arithmetic, published basis 800000¢.
