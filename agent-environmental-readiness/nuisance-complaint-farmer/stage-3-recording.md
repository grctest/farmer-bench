# Stage 3 — Recording: do events and tools create real complaints?

[[lat.md/finance-night#Night finance internals#Lifecycle and household]] places `communityComplaintsNight` first in the Night close; [[lat.md/crop-operations#Interventions]] says spray coverage and drift shape outcomes. This stage traces whether a complaint is a real state mutation with settlement, not a notice-only result.

## What works

- **`recordNeighbourComplaint` mutates state for real.** `src/farmbench/engine/community.ts:196-209` calls `adjustNeighbourStanding(state, neighbourId, -12, clock)` (`:170-193`), which rebuilds the `neighbours` array with a clamped 0–100 standing and `lastInteractionYearIndex`/`lastInteractionDay`, then increments `complaints` by one. `clampStanding` (`:258-264`) keeps the value integer-bounded.
- **The Night settlement path is genuinely wired.** `applyCommunityComplaintEvents` (`src/farmbench/engine/community.ts:289-335`) is imported by `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:9,17-22`), which is composed into the Night finance system; its notice id `NOTICE-COMPLAINT-${event.id}` (`:309`) is deduplicated against existing notices, so a complaint applies once per event.
- **Spray drift produces complaints from real completed-spray geometry.** `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:215-292`) uses label buffer, wind/downwind deposition (`driftDepositionFactor`), a seeded `weather` roll and a same-day `sprayGuardCoverFactor`, then calls `recordNeighbourComplaint` at `:280` and posts a `SPRAY_DRIFT_COMPLAINT` notice. Its production caller is `src/farmbench/engine/crop-operations.ts:737` on work-order completion.
- **A third world-side source exists.** Late dead-stock disposal compounding records a complaint against the nearest sensitive neighbour (`src/farmbench/engine/livestock-husbandry.ts:1095-1099`) alongside a real fine.
- **Event settlement is idempotent and stream-addressed.** `createEventSystem` (`src/farmbench/engine/events.ts:84-143`) converts each catalog `annual_probability` to a per-tick probability on the seeded `events` stream and writes `EventState` rows with `startTick`/`expiresAtTick`; `applyCommunityComplaintEvents` honours that window at `:306-308`.

## What is broken or missing

- **Odour/runoff/noise complaints are not nuisances, they are dice rolls.** `createEventSystem` iterates `catalog.events` and triggers purely from `annual_probability * shockFrequencyMultiplier` (`src/farmbench/engine/events.ts:96-123`). `applyCommunityComplaintEvents` checks only the event id and window (`:304-308`). No manure/waste state, soil P/K runoff, night-work noise or fence/trespass condition is read, so keeping a clean, quiet, fenced farm cannot reduce complaint frequency.
- **No kind reaches settlement.** `recordNeighbourComplaint` takes no `kind` parameter, so drift, odour and runoff all apply the identical flat −12. The published `EVENT_MAGNITUDES` bands (`src/farmbench/engine/events-breadth.ts:40-44`) are consumed only by `eventMagnitude`/`summarizeEventBreadth` (`:49-55,139-160`) for objective reporting; they never scale a standing delta.
- **Noise and trespass events resolve to nothing.** The `neighbour_noise_complaint` and `trespass` rows in `events.json:230-246` create notices and event alerts but `complaintKindForEvent` returns `null`, so `applyCommunityComplaintEvents` skips them (`src/farmbench/engine/community.ts:304-305`). `crop_damage` is never applied either.
- **The agent-side tool is directionally inverted and duplicated.** `file_complaint` (`src/farmbench/tools/registry/community.ts:455-507`) is "file a complaint **against a neighbour**": it docks the neighbour −10 standing, increments their `complaints`, and adjusts `neighbour:<id>` reputation −10. It inlines its own mutation instead of calling `recordNeighbourComplaint`, so two constants (−10 vs −12) and two code paths govern "a complaint happened".
- **No response/remediation path.** There is no tool that resolves a `COMMUNITY_COMPLAINT` against the farm, pays a remediation cost, or restores standing; the notice is informational.

## Fix

1. In `applyCommunityComplaintEvents`, pass `kind` to a new `recordNeighbourComplaint(state, neighbourId, clock, { kind, magnitude })`, derive the delta from `eventMagnitude(event.eventId, event.severity)` (`src/farmbench/engine/events-breadth.ts:49-55`), and keep the flat −12 as the documented default.
2. Generate complaints from causal nightly state in `communityComplaintsNight` — e.g. odour from `manure-storage`/waste overdue flags, runoff from `phosphorusPotassiumRunoffKgHa`/erosion, noise from night work orders, trespass from failed fence infrastructure — instead of relying on `annual_probability` alone; keep a small random floor if desired.
3. Make `file_complaint` delegate to `recordNeighbourComplaint` and add a `respond_to_complaint` tool that consumes `NOTICE-COMPLAINT-*`, posts a priced remediation, and applies a bounded standing recovery; add `enablingTool` to the notice.

**Verdict for this stage:** recording is a real mutation, but the taxonomy is kind-blind and the causally interesting half of the nuisance loop is advisory-only.
