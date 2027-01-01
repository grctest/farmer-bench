# Verification

Source-first re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No dispatcher probe, `bun test`, full check chain or live model provider was run.

## Audit configuration

| Parameter | Value |
|---|---|
| Seed (fixed, not executed) | `incident-command-audit-113` |
| Ruleset | `realism_v1` (`run-config.ts:236`) |
| Opening scenario | default `buildStartingState` (standard farm) |
| Horizon | 365 days / 4 phases per day / 1,460 ticks |
| Runtime probe | not performed (no operator authorization); runtime marked not re-probed |

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | Re-derived from the current `src/` tree in this pass |
| `committed-artifact` | Referenced from a committed artifact, not re-run |
| `runtime-probed` | Not used in this pass |
| `historical` | Prior/dated lead only; used for finding IDs |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | yes | yes | yes | 18 |
| `src/farmbench/engine/emergency-response.ts#respondToIncident` | yes | yes | yes | 3 |
| `src/farmbench/engine/emergency-response.ts#incidentContainmentRate` | yes | yes | yes | 6 |
| `src/farmbench/engine/emergency-response.ts#openIncident` | yes | yes | yes | 5 |
| `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/emergency-response.ts#incidentAlerts` | yes | yes | yes | 5 |
| `src/farmbench/engine/emergency-response.ts#incidentResponseOnceKey` | yes | yes | yes | 2 |
| `src/farmbench/engine/emergency-response.ts#incidentLossOnceKey` | yes | yes | yes | 2 |
| `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` | yes | yes | yes | 4 |
| `src/farmbench/engine/emergency-response.ts#incidentContainmentRate` | yes | yes | yes | 6 |
| `src/farmbench/engine/emergency-response.ts#incidentResponseGrade` | yes | yes | yes | 6 |
| `src/farmbench/engine/emergency-response.ts#incidentPostedLossCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES` | yes | yes | yes | 4 |
| `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS` | yes | yes | yes | 5 |
| `src/farmbench/engine/events.ts#scoreEventResponse` | yes | yes | yes | 3 |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | yes | yes | 9 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` | yes | yes | yes | 3 |

## Source files cited

- `src/farmbench/engine/emergency-response.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/events-breadth.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/disaster-recovery-view.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/emergency-response.ts` — present
- `src/farmbench/tools/registry/events.ts` — present

## Tool plumbing traced

- `TOOL_REGISTRY` (`tools/registry.ts`) includes `emergencyResponseToolEntries` (`:183`).
- `providerVisibleTools` (`:1006`) and `exportToolSchemas` (`:1208`) admit the three
  incident tools. Static schema inspection (module load, no dispatcher call) confirmed
  `open_incident.kind` is present but untyped and without `required`/`enum`;
  `respond_to_incident` exposes `incident_id`, `action`, `assetIds`, `asset_ids` with no
  `required`.
- `availableToolsForState` (`:1092`) gates only by phase (`M/A/E` for open/respond,
  `*` for status); no state predicate.
- `invokeToolCore` (`runner/dispatcher.ts:1388-1410`) normalizes with
  `normalizeToolArgKeys` and validates with `validateToolArgs`; committed results are
  checked with `assertStateInvariants` (`:1660`).
- Scheduler/Night callers: `runNightDomainPasses` (`labor-system.ts:551`, `advanceIncidentsNight`
  at `:563`); `events.ts:1217` Night branch calls `applyFloodAssetExposure`.
- Observation: `incidentAlerts` spread in `observe-views.ts:7611`; `disasterRecoveryView`
  in the externalities block (`observe-views.ts:3082-3160`).
- Ledger/NAV: `repairs`/`cash` and `losses`/`cash` postings; `computeNav` reads
  `finance.cashCents` (`scoring.ts:944`) and machinery/structure condition.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/events-markets.md#Events` | yes |
| `lat.md/runner-scripts.md#Emergency response playbooks` | yes |
| `lat.md/environmental-systems.md#Worker safety` | yes |
| `lat.md/finance.md#Night settlement` | yes |

## Summary

- Anchors checked: 18
- Missing anchors: 0
- Zero-caller anchors: 0
- lat.md references unresolved: 0
- Runtime probes: 0
- Source-derived findings: 9 (4 carried open, 5 new)
- Commands run: read-only `rg`, `cat`, `sed`, and one module-load schema inspection via
  `bun -e` that called no dispatcher, no engine tick and no test runner.
- Files modified outside this report folder: none.

---

## Post-implementation verification (2026-12-31)

All commands ran with `timeout 180`. No full suite, whole-repo type check, build,
benchmark or golden regeneration was run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/incident-readiness-v6.test.ts` | PASS — 12 pass, 0 fail (covers F113-01..F113-09) |
| `bun test tests/unit/engine/emergency-response.test.ts` | PASS — 6 pass, 0 fail (dispatch contract updated for closed schema) |
| `bun test tests/unit/engine/flood-machinery-emergency.test.ts` | PASS — 14 pass, 0 fail (dispatcher test now seeds an active flood event) |
| `bun test tests/unit/engine/incident-deadline.test.ts tests/unit/engine/compound-disaster-implementation.test.ts` | PASS — 13 pass, 0 fail |
| `bun test tests/unit/engine/extreme-events-crisis-readiness.test.ts` | PASS — 8 pass, 0 fail (F-11 idempotence preserved) |
| `bunx biome check <touched files>` | PASS — 0 errors, 5 pre-existing project warnings |
| `bunx lat check` | Ran; reports 278 pre-existing repository-wide errors unrelated to this report; our touched `lat.md` links resolve (`MAX_RETAINED_CONTAINED_INCIDENTS`, `incidentDeadline`) |

Touched implementation files:

- `src/farmbench/engine/emergency-response.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/disaster-recovery-view.ts`
- `src/farmbench/tools/registry/emergency-response.ts`
- `src/farmbench/tools/tool-codes.ts`
- `lat.md/runner-scripts.md`

Touched tests:

- `tests/unit/engine/incident-readiness-v6.test.ts` (new)
- `tests/unit/engine/emergency-response.test.ts` (stale contract updated)
- `tests/unit/engine/flood-machinery-emergency.test.ts` (active flood event seeded for dispatcher test)

Notes:

- `tests/unit/tools/reference-drift.test.ts` and `tests/unit/tools/registry-inventory.test.ts`
  fail on unrelated pre-existing schema/registry drift (`set_automation`, `sell_structure`,
  canonical tool union), not on incident surface changes.
- No golden/reference artifacts were regenerated.
