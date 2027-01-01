# Verification

Static verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime dispatcher probe was run. Evidence class: `source-verified` throughout.

## Source symbol anchors

Every anchor cited by the prompt resolves in the current tree (file present, symbol present, exported).

| Anchor | File present | Symbol present | Exported | References across `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` | yes | yes | yes | 2 files |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 4 files |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 4 files |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 5 files |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | 2 files |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 3 files |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 4 files |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 2 files |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 15 files |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` | yes | yes | yes | 3 files |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` | yes | yes | yes | 4 files |
| `src/farmbench/engine/wildlife.ts#wildlifePressure` | yes | yes | yes | 2 files |
| `src/farmbench/engine/wildlife.ts#wildlifeObservation` | yes | yes | yes | 4 files |
| `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` | yes | yes | yes | 2 files |
| `src/farmbench/engine/wildlife.ts#installWildlifeControl` | yes | yes | yes | 2 files |
| `src/farmbench/engine/wildlife.ts#controlEfficacy` | yes | yes | yes | 4 files |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | 4 files |
| `src/farmbench/core/rng.ts#RNG_STREAMS` | yes | yes | yes | 3 files |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | yes | 3 files |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 5 files |
| `src/farmbench/engine/wildlife.ts#observedWildlifePressure` | yes | yes | yes | 1 file (`wildlife.ts`) |
| `src/farmbench/engine/wildlife.ts#wildlifeAlerts` | yes | yes | yes | 2 files |
| `src/farmbench/engine/wildlife.ts#wildlifeCropDamageComplaint` | yes | yes | yes | 2 files |
| `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` | yes | yes | yes | 2 files |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | yes | yes | yes | 4 files |
| `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` | yes | yes | yes | 2 files |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 10 files |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 147 files |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 14 files |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 15 files |
| `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | yes | yes | yes | 2 files |
| `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` | yes | yes | yes | 2 files |
| `src/farmbench/engine/wildlife.ts#freshWildlifeObservation` | yes | yes | yes | 3 files |

## Registry and schema parity checks (static)

| Check | Result | Evidence |
|---|---|---|
| Exactly one registration per wildlife tool | Pass | `wildlifeToolEntries` spread once into `orderedTools`; each name occurs once in `providerVisibleTools`. |
| Domain / phase | Pass | `scout_wildlife` and `install_wildlife_control`: domain `field_work`, phase `M/A/E`, not readOnly; `get_wildlife_status`: domain `field_work`, phase `*`, `readOnly: true`. |
| Availability predicate | Pass | No `available`/prerequisite predicate on any wildlife entry; unconditional within phase. |
| Duplicate registrations | Pass | None for these three names. |
| Provider schema closed | Pass | All three `additionalProperties: false`; `scout_wildlife` 60 props, `install_wildlife_control` 400 props, `get_wildlife_status` 8 props. |
| Required alternatives | Pass/neutral | None of the three declares `required`; empty calls validate and are then rejected by the handler (`UNKNOWN_FIELD`). |
| Alias admission | Pass with note | Provider advertises canonical snake_case (`field_id`, `control_id`); dispatch schema also admits `fieldId`, `controlId` through `aliasExpandedSchema`. |
| camel↔snake normalization | Defect (VP-62-1) | `normalizeToolArgKeys` mirrors strings/numbers only; boolean `advisory_only` is not mirrored to the handler's `advisoryOnly` read. |
| dry_run | Pass | All three are in a `DRY_RUN_DOMAINS` domain (`field_work`), so `TOOL_REGISTRY` wraps them with `withDryRunEntries`; a preview leaves state untouched. `get_wildlife_status` does not advertise `dry_run` in its provider schema. |
| Error codes registered | Pass | `DUPLICATE_CONTROL`, `BELOW_ECONOMIC_THRESHOLD`, `RECORD_CAP_EXCEEDED`, `NO_WILDLIFE_OBSERVATION` are in `TOOL_RESULT_CODES`/`CANONICAL_TOOL_ERROR_CODES`. |

## Behavioural checks (source, not probed)

| Check | Result | Evidence |
|---|---|---|
| Seam absent → factor exactly 1 | Pass | `wildlifeFieldFactor` returns 1 when `field.wildlife === undefined` or `daysPlantedFor < 0`. |
| Seam created by scouting | Pass (by design) | `recordWildlifeObservation` writes `field.wildlife` for any non-zero draw. |
| Seam created by installing a control | Pass | `installWildlifeControl` writes `field.wildlife` when it accepts a control. |
| Control suppresses only loss | Pass | suppression enters as `1 − efficacy`; no code path adds damage when a control is installed. |
| Non-stacking | Pass | `wildlifeDamageRemainingForSpecies` takes the minimum remaining over active controls. |
| Expiry | Pass | `controlEfficacy` returns 0 after `persistenceDays`; install prunes expired records. |
| Damage cap | Pass | `min(MAX_WILDLIFE_DAMAGE_SHARE = 0.18, damage)` applied before `1 − headline`. |
| Night complaint path | Pass | `applyWildlifeNightComplaints` reached through `applyCommunityComplaintEvents` ← `communityComplaintsNight` ← `createFinanceSystem`. |
| Complaints bounded/deduped | Pass | 1 per Night; 7-day same-code suppression; notice ids embed field/year/day. |
| Standing persists and prices | Pass | `recordNeighbourComplaint` → `adjustNeighbourStanding`; standing feeds multipliers and NAV bucket. |
| Ledger balanced | Pass | `postLedgerEntry` enforces debits = credits; finance cash re-derived from the ledger in both handlers. |
| Invariants | Pass | `assertCropAnimalCareState` (called from `assertStateInvariants`) caps 4 controls / 12 observations, validates `controlId`, `day` in 1..365 and observation values finite 0..1. |
| State survives year boundary | Pass (source) | Controls/observations store `installedYearIndex`/`yearIndex`; `controlEfficacy` and freshness formulas use the year index. |
| Hidden pressure exposure | Defect | M-62-1 (aggregate factor only) and VP-62-2 (stale recommendations). |
| Flat crop value in gate | Defect | VP-62-3. |
| No owner-hour charge | Defect | VP-62-4. |

## Commands run (read-only)

- `rg` symbol/caller searches across `src/farmbench`.
- Static import of the tool registry through `bun` to print `providerVisibleTools`/`exportToolSchemas` properties for the three wildlife tools (`additionalProperties`, `required`, key lists).
- Static import of `normalizeToolArgKeys` and `TOOL_ARG_ALIASES` to verify boolean alias handling.
- No dispatcher invocation, no state mutation, no test suite, no provider call.

## What is not verified

- Fixed-seed runtime behaviour of the three tools, ledger and observation output on `--seed 1` over 365 days (not re-probed, per prompt instructions).
- The economic profitability of the persona (see `07-profit.md`).
- Whether a live agent would choose the correct species/control sequence from the published data alone.

## Implementation verification (2026-12-31)

Commands run after the remediation (all wrapped in `timeout 180`):

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-vertebrate-pest-farmer.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/wildlife.test.ts tests/unit/engine/wildlife-scout-noop.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/biofixes-wildlife.test.ts tests/unit/engine/p1-wildlife-pressure.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/helper-readout-wiring.test.ts` | 6 pass, 0 fail |
| `bun test tests/strict-policy-gates.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-precision-agronomy-farmer.test.ts -t "PA6-04"` | 1 pass, 0 fail |
| `bunx biome check <touched files>` | exit 0; 7 pre-existing warnings |
| `lat check` | no new errors in edited wildlife/invariants sections; 302 pre-existing repo-wide errors |

Also verified statically: `exportToolSchemas()` for `install_wildlife_control` declares `advisory_only`, `advisoryOnly`, `enforce_payback`, `enforcePayback` as booleans with `additionalProperties: false`.

Known pre-existing failure unrelated to this remediation: `bun test tests/unit/backlog-r4-engine-fields-a.test.ts` fails in `observe-views.ts#floweringProjectionFor` on fixture crop stands lacking `gddTarget`.
