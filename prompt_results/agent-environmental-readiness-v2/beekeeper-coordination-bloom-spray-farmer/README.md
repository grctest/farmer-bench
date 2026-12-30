# Prompt: The beekeeper-coordination-bloom-spray farmer

Audit of whether bloom-time spray/beekeeper coordination is live and consequential end-to-end through the public tool surface over a fixed-seed 365-day year (`--seed 1`). Re-derived from current `src/` and `lat.md/` on 2026-12-28.

## Overall verdict

**Ready — the coordination loop and its agent-facing read side are live, wired, and verified end-to-end (implementation completed 2026-12-30).**

All 14 findings in [findings-and-fixes.md](findings-and-fixes.md) are Implemented and verified; none is blocked. The original audit evidence below is retained for reference.

What is now enforced (verified by fixed-seed probes and `tests/unit/engine/beekeeper-coordination-readiness.test.ts`):

- Coordination checks the sprayed field (not the colony seam), a live notice is bound to one spray order, and the notice can be filed without a registered sprayer (with `apiaryId` validated).
- `coloniesForaging` is live and adjacency-aware: dead colonies and distant yard hives no longer trip `POLLINATOR` or the bloom-without-notice efficacy cut.
- `get_observation` publishes per-field/per-product label previews (`v6.fieldLabelGates`) with live `POLLINATOR` reasons; `get_apiary_quality` and `get_spray_stop_status` publish `pollinatorNoticeActive`, `noticeDaysRemaining`, `sprayInFlight` and live drift exposure; `get_bee_spray_status` is a real registered tool.
- A pre-spray `crop:pollinator_notice_required` alert fires on flowering stands beside live foraging hives without a notice.
- The harvest bee-hazard factor scales by live effective hives and halves for coordinated bloom sprays; neighbour drift complaints are notice-aware.
- `assess_hive_siting` accepts its documented site/distance arguments.

What works (runtime-probed, seed `1`):

- `spray_field` books a bloom insecticide on a flowering field beside live hives and returns explicit warnings: `bloom_spray:pollinator_hazard`, `POLLINATOR_ADJACENCY`, and `pollinatorNoticeActive: false`. With `labelPolicy: 'strict'` (or `strict: true` plus a complete ticket) the same booking returns `LABEL_VIOLATION` with `POLLINATOR` and `RUP_UNCERTIFIED` blocks.
- `manage_sprayer action=notify` persists a 30-day pollinator notice (`POLLINATOR_NOTICE_VALID_DAYS = 30`).
- `createApiarySystem` applies the spray hazard: an uncoordinated bloom spray beside `spray_adjacent` hives dropped colony health (`77 -> 72.9`) and beekeeper standing (`50 -> 38`) and emitted `BEEKEEPER_FALLOUT`; a valid notice suppressed both (`77 -> 78`, standing `50 -> 50`).
- The notice also suppresses the 10% bloom-without-notice spray efficacy cut in `applySprayWorkOrder` and the 25% pollination-contract fee dock (`beekeeperFallout.feeDockShare`).
- The harvest bee-hazard factor is wired to **live** colony state (`population > 0`) in both harvest paths, not a placeholder.

What was broken or missing for an AI agent (pre-implementation audit — all resolved, see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)):

- `buildObservation` computes `labelGateInputs` (including a strict label preview) but never publishes it — the destructure at `observe.ts:5595` drops it.
- The conventional `coloniesForaging` test is `state.apiary.length > 0`, so a zero-population colony or a hive 1.2 km away in the yard still trips `pollinatorAllowed`.
- Apiary and contract coordination resolve the notice against the colony's **seam** field (`seam?.fieldId ?? sprayFieldId`) instead of the sprayed field, so notifying the field actually sprayed does not count when the colony is seamed to another field.
- `beeHazardYieldFactor` is a flat 0.88 boolean independent of hive density, proximity, or a pollinator notice.
- `get_observation` has no pre-spray pollinator alert, `get_spray_stop_status` publishes no pollinator readout, `get_bee_spray_status` is a ghost fallback entry, and `assess_hive_siting` rejects every argument at the dispatcher.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | File/symbol resolved and inspected in the current tree. |
| `runtime-probed` | Executed on seed `1` through the engine and tool dispatcher; no live model provider. |
| `doc-derived` | Read from the required non-test `lat.md` docs. |

## Stage reports

- [01-orientation.md](01-orientation.md) — `get_apiary_quality`, `get_bee_treatment_guard`, alarms, spray windows, hive adjacency and standing.
- [02-application-legality.md](02-application-legality.md) — `pollinatorAllowed` and whether bloom spray beside hives blocks or warns.
- [03-off-target-drift.md](03-off-target-drift.md) — `driftOffTarget` and whether drift reaches adjacent hives.
- [04-colony-poisoning.md](04-colony-poisoning.md) — `spray_adjacent` exposure in `createApiarySystem`.
- [05-coordination.md](05-coordination.md) — `notifyPollinators`, notice persistence and what it actually changes.
- [06-standing-yield.md](06-standing-yield.md) — `beekeeperFallout`, `beeHazardYieldFactor`, `nearestSensitiveNeighbour`.
- [07-profit.md](07-profit.md) — whether a fixed-seed 365-day year rewards coordination.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked defects and exact fixes.
- [verification.md](verification.md) — anchor table, probe log and evidence classes.

## Probe summary (seed `1`, pre-implementation audit)

| Check | Result | Evidence |
|---|---|---|
| `get_observation` `labelGateInputs` published | **absent** (computed, dropped) | `runtime-probed` |
| `checkApplicationLabel` bloom+foraging | `allowed:false POLLINATOR` | `runtime-probed` |
| `spray_field` bloom booking (standard) | `QUEUED` with `bloom_spray:pollinator_hazard`, `POLLINATOR_ADJACENCY` | `runtime-probed` |
| `spray_field` strict booking | `LABEL_VIOLATION: RUP_UNCERTIFIED + POLLINATOR` | `runtime-probed` |
| Uncoordinated spray_adjacent at bloom | health `77 -> 72.9`, beekeeper standing `50 -> 38`, `BEEKEEPER_FALLOUT` | `runtime-probed` |
| Coordinated (notice on sprayed field) | health `77 -> 78`, beekeeper standing `50 -> 50`, no fallout | `runtime-probed` |
| Notice on sprayed field + colony seamed to F-002 | **still fallout** (bug) | `runtime-probed` |
| Full 365-day apiary, 30 bloom-spray days | careless: honey ~5.998 kg/hive, standing 0, 5 fallouts; coordinated: ~6.006 kg/hive, standing 50 | `runtime-probed` |
| `beeHazardYieldFactor` bloom insecticide + live colony | `0.88` (flat) | `runtime-probed` |
| `assess_hive_siting` with `siteKind` | `VALIDATION_ERROR` (no schema properties) | `runtime-probed` |
| `get_bee_spray_status` | `UNKNOWN_TOOL` though present in fallback JSON | `runtime-probed` |

## Scope

Lens only: bloom-time spray risk to bees/honey/standing and the coordination that changes it. Crop agronomy, cattle, poultry, greenhouses and marketing are inspected only where the apiary hazard or coordination path needs them. Owner home life and post-death succession are out of scope.

## Method

- Read `README.md` and the required non-test `lat.md` docs (notably `compliance-trade.md`, `community-welfare.md`, `precision-agronomy.md`).
- Traced every prompt-cited symbol in current `src/`, checking callers and state mutation with `rg`.
- Ran fixed-seed (`1`) engine and dispatcher probes; no live model provider, no persistence.
- Overwrote the existing report files in this folder; no `prior/` or `probes/` directory exists or was modified.
