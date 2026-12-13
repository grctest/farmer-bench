# Partial plan of attack - Observability, operations & spatial

> Scope: the 37 partially-supported reports grouped because they all need the engine's already-computed truth (notices, zones, capacity, grid telemetry) to reach one of four player surfaces: the Farm Desk, the Work Orders desk, the Day Clock/Night brief, and the Field map. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open in this area**: `observability/04-opportunity-rotation-farmer.md`, `operations/12-coverage-run-cap-fallback-farmer.md`, `spatial/01-burn-threshold-farmer.md`, `spatial/11-cell-kernel-close-farmer.md`, `spatial/12-zone-strip-geometry-farmer.md`, `spatial/14-layer-inventory-farmer.md` (Not supported); `observability/12-prompt-budget-truncation-farmer.md` (Needs core work). Grid checkpoint/codec evidence and a true world id are still missing.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

The shared player loop is "look at the farm, understand what changed, act on it". Every member fails at the same seam: the engine knows the answer (a due chore, a capped notice, a paused order, an acreage-weighted zone mean, an LOD downgrade) but no component reads it, or reads it as one flat string. Fixing the observation projection and one desk per surface improves many reports at once.

The 37 reports cluster by the surface they actually need, not by their folder:

| Surface | Members | What they need |
|---|---|---|
| Farm Desk / observation | observability 01, 02, 03, 05, 06, 08, 10, 11, 13, 09 | Typed slices, notices, alerts, deadlines, imagery, fidelity |
| Day Clock / Night | operations 01, 02, 08, 15, 16; observability 07 | Phase strip, sleep, Night brief, close checklist |
| Work Orders / people | operations 03, 04, 05, 06, 07, 09, 10, 11, 13, 14 | Status, queue, paused rail, capacity, eligibility, lock |
| Field map / grid | spatial 02, 03, 04, 05, 06, 08, 09, 10, 13, 15, 16; operations 05, 06 | Zones, coverage, LOD, checkpoints, cache, parity |

Several members appear in two rows (e.g. operations/05 needs both the queue board and the coverage overlay); the plan below still counts every report at least once.

## Reports covered (37)

- observability (11): `extra-prompts/observability/01-observation-surface-farmer.md`, `extra-prompts/observability/02-notice-cap-farmer.md`, `extra-prompts/observability/03-readiness-blind-spot-farmer.md`, `extra-prompts/observability/05-deadline-horizon-farmer.md`, `extra-prompts/observability/06-cross-domain-alert-farmer.md`, `extra-prompts/observability/07-phase-wake-farmer.md`, `extra-prompts/observability/08-zone-observability-farmer.md`, `extra-prompts/observability/09-stale-observation-farmer.md`, `extra-prompts/observability/10-fidelity-level-farmer.md`, `extra-prompts/observability/11-observation-delta-integrity-farmer.md`, `extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md`
- operations (15): `extra-prompts/operations/01-four-phase-clock-farmer.md`, `extra-prompts/operations/02-night-mutation-gate-farmer.md`, `extra-prompts/operations/03-work-order-lifecycle-farmer.md`, `extra-prompts/operations/04-capacity-binding-farmer.md`, `extra-prompts/operations/05-sorting-rasterization-farmer.md`, `extra-prompts/operations/06-zone-commit-farmer.md`, `extra-prompts/operations/07-carryover-resume-farmer.md`, `extra-prompts/operations/08-night-passes-farmer.md`, `extra-prompts/operations/09-batch-rollback-farmer.md`, `extra-prompts/operations/10-locks-deadlines-dryrun-farmer.md`, `extra-prompts/operations/11-overhead-reserve-capacity-farmer.md`, `extra-prompts/operations/13-paused-ttl-overdue-bump-farmer.md`, `extra-prompts/operations/14-qualification-daylight-gate-farmer.md`, `extra-prompts/operations/15-night-asset-effects-farmer.md`, `extra-prompts/operations/16-night-labour-finance-close-farmer.md`
- spatial (11): `extra-prompts/spatial/02-partial-coverage-application-farmer.md`, `extra-prompts/spatial/03-cell-weather-farmer.md`, `extra-prompts/spatial/04-one-metre-grid-farmer.md`, `extra-prompts/spatial/05-zone-rollup-farmer.md`, `extra-prompts/spatial/06-sharded-parity-farmer.md`, `extra-prompts/spatial/08-grid-snapshot-replay-farmer.md`, `extra-prompts/spatial/09-lod-delta-farmer.md`, `extra-prompts/spatial/10-zone-observability-settlement-farmer.md`, `extra-prompts/spatial/13-grid-world-isolation-farmer.md`, `extra-prompts/spatial/15-field-delta-codec-farmer.md`, `extra-prompts/spatial/16-rollup-cache-coherence-farmer.md`

## Shared gaps

- **Notices never reach the player.** `TurnContext` exposes no notices, `journal-panel.tsx:30-125` has no notices tab and `records.ts` skips them, so a capped notice list, an automation skip, an LOD downgrade or a zone commit is silent (observability/02, /06; operations/08, /13, /15; spatial/09).
- **`TurnContext` under-types and under-projects.** `observation` is `unknown` (`protocol.ts:1194`) and finance, infrastructure, apiary, readiness are `unknown` too (`:934-955`); pending inputs, domains, capacity, cash flow and zones are published by the engine but absent from the context (observability/01, /10, /11; operations/11; spatial/05).
- **Zones are engine truth with no surface.** Zones are in `FieldObservation` (`observe.ts:1005`) and acreage-weighted rollups exist (`grid-tick.ts:954-1082`), yet `field-desk.tsx:98` `scalarEntries` drops arrays and no zone board, weight share or quality gauge exists (observability/08; operations/06; spatial/05, /10, /16).
- **Work Orders are a raw id list.** No status board, queue ranking, "why this order?", paused rail, TTL countdown or capacity board - the scheduler's real rules stay invisible (operations/03, /05, /07, /11, /13, /14).
- **The clock and Night are unnamed.** No phase strip, sleep dialog or boundary receipt, and Night is only dimmed buttons with a generic reason (operations/01, /02; observability/07).
- **Grid telemetry is deep but raw.** `get_grid_status` carries LOD, memory, cache scope/version and checksums (`tools/registry/grid.ts`) but renders as an unlabelled definition list; no map detail badge, cap meter, checkpoint card or evidence card exists (spatial/04, /08, /09, /13, /15, /16).
- **Honest states are inverted.** `farm-summary.tsx:39` always asserts "Standard · scored"; journal tab counts show the full length while lists slice to 10; a missing date coerces to zero (observability/08, /10, /05).
- **Previews cannot explain themselves.** The Review stage always opens, even when a tool does not accept `dry_run`, and the preview never says "nothing has changed" or why it is unavailable (operations/09, /10; operations/04, /14 need previews the scheduler refuses today).
- **Frontend types lag the engine.** Work orders stay `unknown[]` (`protocol.ts:1201`), deadlines `unknown[]` (`:1198`), and `api/types.ts` does not type the observation, so every card re-parses payloads by hand and loses structure (operations/03, /10; observability/11, /13).

## Shared foundations (build once)

- **Observation projection v2** - type and publish notices/`noticeCount`/`noticesDropped`, zones, domains, readiness, capacity, `pendingInputs`, `cashFlow` and a `spatial` block into `TurnContext` (`src/_elysia/app/src/protocol.ts`, built in `src/farmbench/runner`). Serves 15+ members.
- **Farm Desk shell** above the map in `GameScreen.tsx`: freshness stamp, domain strip, "Needs you" queue, slice drawer and estimate labels. Replaces the 8-item heuristic suggestions panel as the primary Guided surface (observability/01, /03, /05, /06, /11).
- **Zone Board** reused by the Field desk, the zone-commit flow and settlement: zone table (acres, crop, stage, state word), acreage-weighted quality gauge, cache/stale chip, commit stamp and verb (observability/08; operations/06; spatial/05, /10, /16).
- **Work Orders desk** with four tabs - Status board, Queue, Paused/Overdue, Capacity - each reading the scheduler's own data and offering only legal verbs (operations/03, /04, /05, /07, /11, /13, /14).
- **Day Clock + Night brief**: four-segment phase strip, sleep dialog with preview, boundary receipt, and a Night section that lists blocked actions, standing rules, assets and the labour/finance close in order (operations/01, /02, /08, /15, /16; observability/07).
- **Field-map layer control + Grid drawer + season-recap evidence card**: map detail choice, zoom readout, cap meter, LOD badge, checkpoint detail and a pass/fail/unavailable evidence section (spatial/04, /06, /08, /09, /13, /15, /16).

## Plan of attack

- **Phase 1 - Shared foundations (P0):**
  - `[L]` Observation projection v2: typed slices plus the notices stream and cap counters in `TurnContext`; a notices tab in the journal with total-versus-visible. - serves: observability/{02,06,08,10,11,13}, operations/{08,13,15}, spatial/09
  - `[L]` Farm Desk shell: header with day, phase, cash and a freshness stamp that turns amber when the phase moved; "Needs you" queue ordered by due urgency; slice drawer with source badge and enabling tool; cash strip with settled/committed/expected labels. - serves: observability/{01,03,05,06,11}
  - `[L]` Zone Board on the Field desk: zone rows from the published array, quality gauge, weight share, updated-day chip, stale badge, zone sheet with commit verb and before/after multiplier. - serves: observability/08; operations/06; spatial/{05,10,16}
  - `[L]` Work Orders desk: status board grouped by status with a job drawer and timeline; queue board with priority chip and a "Why this order?" popover quoting the real comparator; paused/overdue rail with TTL bar and resume conditions; capacity board with crew-hour bar, reserve slice and truck pips. - serves: operations/{03,04,05,07,11,13,14}
- **Phase 2 - Clock and Night (P0/P1):**
  - `[L]` Day Clock card replacing the phase banner: four segments, "Day N of 365", next-boundary line, "Next phase" + "Sleep..."; sleep dialog with day stepper, per-day commit preview, season-end pin, interrupt choice and a counted confirm; boundary receipt strip. - serves: operations/01; observability/07
  - `[M]` Night desk: blocked-action sheet naming what waits for Morning; standing-rules panel with capability labels and last-night outcome; asset rack with power/service badges and "last night" line; Night Close checklist (delegation review, worker performance, finance, payroll preview). - serves: operations/{02,08,15,16}
- **Phase 3 - Field map and grid (P1):**
  - `[M]` Grid drawer + map detail card: 1/5/10 m choice with cells, chunks and memory estimate; zoom readout; cap meter; LOD downgrade banner and per-field detail badge with the 1→5→10 reason. - serves: spatial/{04,09}
  - `[M]` Coverage paint receipt: worked mask with buffer hatch, rate card, worked-versus-planned acres, simplification note, drift forecast-versus-actual and pest-movement card. - serves: spatial/02; operations/05
  - `[M]` Field readings layer: per-cell rain/temperature/hail inspector with a LOD notice, plus a Field Imagery card with taken day, valid-until line, confidence meter, sensor picker and prescription action with plain failure reasons. - serves: spatial/03; observability/09
  - `[M]` Checkpoints + world identity: checkpoint list (date, day, field, id, checksum prefix, size), replay dialog that explains branching, codec name/version and mismatch banner, and a session chip showing world id and rollup cache version. - serves: spatial/{08,13,15}
- **Phase 4 - Evidence and long tail (P1/P2):**
  - `[M]` Spatial evidence card in the season recap: geometry, allocation, LOD and cap events, sharded-parity verdict with both digests and the real shard count, world isolation rows, rollup invalidation and codec verification, each pass/fail/unavailable with a link. - serves: spatial/{06,16}; rides: spatial/{04,13}
  - `[M]` Alert Tray + notices tab: severity groups, source attribution, duplicate collapse, cap disclosure, "late domain" note and acknowledge/act-in-place. - serves: observability/{06,02,08}
  - `[M]` Deadline rail + lock banner: urgency-sorted chips with days remaining, consequence text and discharge tool; a 60-day summary; last-actionable-day warning; three-strike indicator on the acting card. - serves: observability/05; operations/10
  - `[M]` Tool receipt panel: truncated/bytes/limit/digest/critical/preview with a verify action, a critical section, a narrow-read button and byte-count formatting. - serves: observability/13
  - `[M]` Batch preflight + rollback receipt: per-step ready/check/fail strip with reasons, send summary ("5 steps - 2 change the grid..."), restored-versus-kept receipt and a before/after compare anchored to the run id. - serves: operations/09
  - `[M]` Fidelity lens badge + compare drawer: Full/Noisy/Delayed/Missing badge with a popover, noisy/delayed styling, missing-slice notice and a compare view against the last full read. - serves: observability/10

Item-to-report coverage check (every member served at least once): observability 01/03/05/11 -> Farm Desk; 02/06/08 -> Alert Tray + notices tab; 07 -> Day Clock sleep; 09 -> readings layer; 10 -> lens badge; 13 -> receipt panel. operations 01 -> Day Clock; 02/08/15/16 -> Night desk; 03/07/13 -> Work Orders rail; 04/11/14 -> capacity board + eligibility; 05 -> queue board + coverage receipt; 06 -> Zone Board; 09 -> batch receipt; 10 -> deadline rail + lock banner. spatial 02 -> coverage receipt; 03 -> weather layer; 04/09 -> grid drawer; 05/10/16 -> Zone Board; 06/13/15/08 -> checkpoint + evidence; 16 -> evidence card.

## Core dependencies

- Projection work in `src/_elysia/app/src/protocol.ts` and `src/farmbench/runner`: notices stream, `domains`, readiness, capacity, `pendingInputs`, `cashFlow`, `spatial` block.
- `WorkOrderObservation` lacks `committedZones` (`observe.ts:1651`), so zone settlement stamps stay unavailable until added.
- Capacity: `get_action_capacity` drops nested `pausedOrders`/livestock/apiary fields in the envelope summary, and there is no `schedulableTrucks` field - the capacity board states "not reported" for those until projected.
- Per-cell weather and imagery are never published from `FieldObservation`; `standardCellWeatherFor` is `advisory-no-caller` (`authority-map.ts:111-118`) - cards show an honest unavailable state.
- `GridWorld` has no stable `worldId` in `SessionView`, and rollup cache stats only exist in operator telemetry (`rollup-cache.ts:229-248`) - the session chip says "world not reported" until a route projects it.
- Per-zone NAV lines exist only behind paginated `get_nav_breakdown` (`observability.ts:1478`); the Zone Board links there rather than reconstructing values client-side.

## Quick wins

- `[S]` Replace the hardcoded "Standard · scored" badge (`farm-summary.tsx:39`) with the resolved ruleset and observability lens, or no badge at all (observability/08, /10).
- `[S]` Disclose every cap: "showing 10 of 34" on the journal inbox/alerts/deadlines tabs so a count never lies (observability/02, /05, /06).
- `[S]` Make `scalarEntries` array-aware so zone rows and layer entries appear on the field card at once (spatial/05, /10).
- `[S]` Preview panel honesty: state "Nothing has changed yet" and, when a preview is unsupported, say why instead of opening an empty Review stage (operations/10).

## Exit criteria

- Re-run the group's 37 prompts; each verdict stays the same or improves, and the ledger is regenerated with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- Notice surfaces show total versus visible, and every notice's enabling tool is reachable; no tab silently undercounts.
- The Zone Board shows acreage-weighted quality, committed stamps and cache freshness; a small high-quality zone cannot outweigh a large poor one.
- Work Orders offers only legal verbs with a plain-language "why this order?" and a TTL countdown; the map detail card states the chosen cell size and any downgrade before a pass is painted.
