# Stage 2 — Taxonomy: is the full complaint vocabulary live?

[[lat.md/community-welfare#Community and welfare#Community standing]] points at `[[src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS]]` as the complaint taxonomy. The persona's whole question is whether odour, runoff, noise and trespass are represented alongside spray drift.

## What works

- **The declared union and list contain all six kinds.** `CommunityComplaintKind` (`src/farmbench/engine/community.ts:13-19`) and `COMMUNITY_COMPLAINT_KINDS` (`:52-59`) both list `drift`, `odour`, `runoff`, `noise`, `trespass` and `crop_damage`. The file also defines `complaintKindForEvent` (`:269-283`) to translate catalog event ids into kinds.
- **Three kinds have a complete catalog-event path.** `src/farmbench/catalog/data/events/events.json` defines `neighbour_drift_complaint` (`:122-129`, 0.05/yr), `neighbour_odour_complaint` (`:131-138`, 0.04/yr) and `neighbour_runoff_complaint` (`:140-147`, 0.03/yr), and `complaintKindForEvent` maps all three.
- **Magnitude bands are published for the whole family.** `EVENT_MAGNITUDES` (`src/farmbench/engine/events-breadth.ts:15-45`) has bands for drift, odour, runoff, **noise** and **trespass** at `:40-44`, so the design intent clearly covers the full taxonomy.

## What is broken or missing

| Kind | Declared | Reachable world-side path | Verdict |
|---|---|---|---|
| `drift` | yes | spray completion `applySprayDriftComplaints` + `neighbour_drift_complaint` event | **live** |
| `odour` | yes | `neighbour_odour_complaint` random event only | live but cosmetic (random) |
| `runoff` | yes | `neighbour_runoff_complaint` random event only | live but cosmetic (random) |
| `noise` | yes | `neighbour_noise_complaint` event exists (`events.json:230-237`) but `complaintKindForEvent` has no case | **no standing effect** |
| `trespass` | yes | `trespass` event exists (`events.json:239-246`) but is unmapped; no `neighbour_trespass_complaint` id exists | **no standing effect** |
| `crop_damage` | yes | `wildlifeCropDamageComplaint` (`src/farmbench/engine/wildlife.ts:322-335`) emits a descriptor consumed only by `wildlifeAlerts` (`:487-496`) | **no standing effect** |

- **`COMMUNITY_COMPLAINT_KINDS` is declaration-only.** No source file imports it: the only references outside `community.ts` are documentation and audit prose. The taxonomy therefore has no single source of truth for tools or settlement.
- **`file_complaint` hardcodes a different, five-item list.** `src/farmbench/tools/registry/community.ts:472` validates `['drift', 'odour', 'runoff', 'noise', 'trespass']`; `crop_damage` is rejected with `VALIDATION_ERROR` even though `wildlifeAlerts` at `src/farmbench/engine/wildlife.ts:492` explicitly tells the agent to "file a crop_damage complaint with file_complaint". That is a hard dead end.
- **`driftComplaintRisk` (`:215-231`) is also unwired**, so no published risk estimate feeds complaint generation or the agent view.

## Fix

1. Import `COMMUNITY_COMPLAINT_KINDS` in `src/farmbench/tools/registry/community.ts` and replace the literal at `:472` so the tool and engine share one list; add `crop_damage` to the valid kinds.
2. Extend `complaintKindForEvent` (`src/farmbench/engine/community.ts:269-283`) with cases for `neighbour_noise_complaint` → `noise`, `trespass` → `trespass`, and a `neighbour_crop_damage_complaint` (or map the wildlife descriptor directly).
3. Either add a `neighbour_trespass_complaint` catalog row in `events.json` or document that `trespass` is the canonical id and map it; keep ids consistent with `EVENT_MAGNITUDES`.
4. Add a unit test asserting that every `CommunityComplaintKind` has (a) an event-id mapping and (b) a tool-accepted filing path, so a future kind cannot be silently advisory.

**Verdict for this stage:** the vocabulary is honest on paper but only half-live in production; noise, trespass and crop_damage are the headline gap.
