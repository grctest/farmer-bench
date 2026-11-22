# Stage 4 — Neighbour water-quality complaint

**Is the externality surfaced as a complaint that changes community standing?**

## Intended design

[[lat.md/community-welfare#Community and welfare#Community standing]] says `[[src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS]]` and `driftComplaintRisk` raise complaints, `[[src/farmbench/engine/community.ts#recordNeighbourComplaint]]` docks standing, and `nearestSensitiveNeighbour` targets the affected neighbour. [[lat.md/finance-night#Night finance internals#Lifecycle and household]] puts `communityComplaintsNight` first in the Night order. A runoff event should therefore become a water-quality complaint that costs standing.

## What works

- **The complaint vocabulary and settlement are real.** `CommunityComplaintKind` (`src/farmbench/engine/community.ts:13-19`) and `COMMUNITY_COMPLAINT_KINDS` (`:52-59`) include `'runoff'`. `recordNeighbourComplaint` (`:196-209`) calls `adjustNeighbourStanding(..., −12, clock)` and increments `complaints` — a real, bounded 0–100 standing mutation (`clampStanding` at `:258-264`).
- **A runoff complaint event exists and is rolled.** The catalog defines `neighbour_runoff_complaint` (`src/farmbench/catalog/data/events/events.json:140`: `annual_probability 0.03`, `duration_ticks 3`, `severity high`, `affected_systems ['community','agronomy']`). The event system rolls every catalog event on each tick with `tickProbability = 1 − (1−p)^(1/1460)` (`src/farmbench/engine/events.ts:85-145`), so the event genuinely fires in some seeds.
- **Night settlement applies it.** `complaintKindForEvent` maps `neighbour_runoff_complaint → 'runoff'` (`community.ts:270-283`). `applyCommunityComplaintEvents` (`:289-335`) picks `nearestSensitiveNeighbour` for drift/runoff, calls `recordNeighbourComplaint`, and appends a `COMMUNITY_COMPLAINT` notice exactly once (dedupe by `NOTICE-COMPLAINT-${event.id}`). It runs first each Night via `src/farmbench/engine/finance/lifecycle-night.ts:9,21`. [[lat.md/finance-night#Night finance internals#Lifecycle and household]]
- **Standing is observable.** `get_community`/`get_reputation` return `communityReport(state)` with standing, band and complaint counts (`src/farmbench/tools/registry/community.ts:65-118`). Standing has a small real cash effect in the neighbour-trade path through `communityStandingMultiplier` (`community.ts:72-74`, used by `neighbourPriceCents` at `tools/registry/community.ts:27-33,156`, a ±5% price band).

## What is broken or missing

- **F-06: the complaint is not caused by runoff.** `applyCommunityComplaintEvents` keys solely off a randomly rolled catalog event; nothing in the event's trigger or effect reads `field.erosionLossKgHa`, `PhosphorusPotassiumRunoffKgHa` output, soil P/K, or `waterwayFraction`. A farm with zero runoff can receive a runoff complaint, and a farm washing soil into a waterway can go a whole season without one (3% annual probability). The persona's conservation choices cannot prevent or provoke it.
- **`recordNeighbourComplaint` ignores the kind.** It takes `(state, neighbourId, clock)` only (`community.ts:196-209`); `'runoff'`, `'drift'`, and `'odour'` all cost the same −12. The "water-quality complaint" is a generic standing debit with a different notice string.
- **F-09: the `file_complaint` tool is inverted for this persona.** `src/farmbench/tools/registry/community.ts:458-505` files a complaint **against** a neighbour (lowers *their* standing by 10, increments *their* count, records reputation −10). Its description even lists `runoff` as a valid kind, but the farm is the complainant, not the defendant. There is no tool for an agent to respond to, contest, or remediate a runoff complaint against itself.
- **F-09 (dup/divergent taxonomy).** `file_complaint` hardcodes `validKinds = ['drift','odour','runoff','noise','trespass']` (`community.ts:472`) instead of importing `COMMUNITY_COMPLAINT_KINDS`, silently omitting `'crop_damage'`. Two complaint-kind lists exist.
- `events-breadth.ts:42` publishes a magnitude band for `neighbour_runoff_complaint` (`low 0.35, high 0.85`) but the complaint settlement uses a flat −12; the band is not consulted. [[lat.md/events-markets#Markets and risks#Event magnitude and breadth]]
- `nearestSensitiveNeighbour` (`:234-250`) correctly prefers beekeepers, water bodies, sensitive-crop neighbours and towns, so *which* neighbour complains is sensible — it is the *that* (random) and *why* (not runoff) that are wrong.

## Verification notes

Sources opened: `src/farmbench/engine/community.ts:13-19,52-59,196-209,215-250,258-283,289-335`, `src/farmbench/engine/finance/lifecycle-night.ts:9,21`, `src/farmbench/engine/events.ts:85-145`, `src/farmbench/catalog/data/events/events.json:140`, `src/farmbench/tools/registry/community.ts:27-33,65-118,458-505`, `src/farmbench/engine/events-breadth.ts:40-43`. No runtime probe (EIO).

## Fix pointer

F-06 (drive the complaint from a real runoff/waterway event), F-09 (fix direction/taxonomy and add a response tool), F-04 (surface the complaint before/at onset) in [findings-and-fixes.md](findings-and-fixes.md).
