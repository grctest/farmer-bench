# Stage 2 — Taxonomy (nuisance-complaint farmer)

## Design intent

`lat.md/community-welfare.md#Community standing` names `COMMUNITY_COMPLAINT_KINDS` and states complaints are raised by neighbour sensitivity and distance; the persona asks whether odour, runoff, noise and trespass are all represented, not only spray drift.

## Exposed / reachable / functional — fully ready

- `CommunityComplaintKind` (`src/farmbench/engine/community.ts:32-38`) and `COMMUNITY_COMPLAINT_KINDS` (`:71-78`) list all six kinds: `drift`, `odour`, `runoff`, `noise`, `trespass`, `crop_damage`.
- The constant is **live** (old "dead constant" finding resolved): `file_complaint` imports and validates against it (`tools/registry/community.ts:4,486-504`), `respond_to_complaint` uses it for kind resolution (`:673-681`), and `complaintChain` uses it to classify notice codes (`community.ts:638-640`).
- `complaintKindForEvent` (`:367-388`) maps catalog events for all six (including `neighbour_noise_complaint`, `trespass`/`neighbour_trespass_complaint`, `crop_damage`/`neighbour_crop_damage_complaint`).
- `causalComplaintSignals` (`:440-495`) generates odour (spills/manure violations), runoff (erosion >25 kg/ha or manure runoff), noise (night harvest/till/mow work orders), trespass (open animal-escape incidents) and drift (spray violations); wildlife crop-damage and security trespass signals are added in `applyCommunityComplaintEvents` (`:878-879`).
- Magnitudes use published event bands via `complaintStandingDelta` (`:122-130`), so a complaint's standing debit scales with severity rather than a flat −12.

## Broken / missing for an AI agent

- None blocking. The taxonomy is single-sourced and every kind has both an event/causal path and an agent-facing `file_complaint` path.

## How to fix

Add a table-driven test asserting every `CommunityComplaintKind` is event-mapped, causally generatable and tool-fileable (guards against future drift back to a five-kind literal).
