# 2. Taxonomy

## Scope

`COMMUNITY_COMPLAINT_KINDS` — are odour, runoff, noise and trespass all
represented, not only spray drift?

## What works (runtime-probed)

`COMMUNITY_COMPLAINT_KINDS` (`src/farmbench/engine/community.ts:125`) is six
kinds: **drift, odour, runoff, noise, trespass, crop_damage** — all four
nuisance kinds named by the prompt are live.

`file_complaint` accepts every kind and mutates state: on seed 1 against
`neighbour-hansen` at magnitude 1, standing moved 50→44 (drift), 44 (odour),
43 (runoff), 45 (noise), 44 (trespass), 43 (crop_damage), each incrementing
`complaints` and appending a `complaintRecords` row. An unknown kind returns
`VALIDATION_ERROR` with `validKinds` (the full six-kind list).

The catalog event rail carries five of the six (`neighbour_drift_complaint`,
`neighbour_odour_complaint`, `neighbour_runoff_complaint`,
`neighbour_noise_complaint`, `trespass`), all with `trigger: "community"` and
annual probability 0.03–0.05. `crop_damage` has no catalog event and is reached
through wildlife (`wildlifeCropDamageComplaint`) or `file_complaint`.

Driving those five events through the night consumer
(`applyCommunityComplaintEvents`) creates a `COMMUNITY_COMPLAINT` notice and a
real `complaintRecord` for each kind. The causal night path
(`causalComplaintSignals`, `community.ts:1267`) covers odour (waste spill or
`manure_*` violation), runoff (field erosion > 25 kg/ha or `manure_runoff`
violation), noise (pending harvest/till/mow work order), trespass (open
`animal_escape` incident), drift (`spray_*` violation); wildlife adds
crop_damage and security alarms add trespass.

The kind→debit bands come from the event-magnitude table
(`events-breadth.ts`): noise 5 points, drift/odour/trespass 6, runoff and
crop_damage 7 at magnitude 1.

Docs: `lat.md/community-welfare.md` ("category-specific magnitudes come from the
six kinds in `COMMUNITY_COMPLAINT_KINDS` — drift, odour, runoff, noise, trespass
and crop damage"), `lat.md/environmental-systems.md` ("Waste handling"),
`lat.md/tool-catalog.md`.

## What is broken or missing for an AI agent

1. **Event severity does not change complaint magnitude.**
   `applyCommunityComplaintEvents` calls
   `eventMagnitude(complaintEventId(kind), event.severity)` without a
   `rawSeverity`, and `eventMagnitude` returns the band midpoint whenever a
   band exists. A `high`-severity runoff event and a `low`-severity one both
   produce the same standing debit. (Probe: all five event complaints at
   severity `medium` yielded the kind midpoint; `noise` 0.43, the rest 0.5/0.6.)
2. **No kind beyond `crop_damage` is reachable via a catalog event**, and the
   catalog has no crop-damage event at all; the event rail and the wildlife rail
   are the only event-level sources. This is acceptable but means the catalog
   event probabilities alone can never produce a crop_damage complaint.
3. **Complaint kinds are not in the observation or `get_community` payload** —
   discoverable only from `file_complaint`'s description text or a
   `VALIDATION_ERROR` response.
4. **The kinds are not economically distinct.** Every kind converges to the same
   standing-debit lever (5–7 points at magnitude 1). There is no per-kind fine,
   access block, contract change or cleanup requirement; two kinds that happen to
   share a band are indistinguishable after the notice is consumed.

## Fixes (file/symbol level)

- `src/farmbench/engine/community.ts:1763` — pass a real severity magnitude for
  catalog events (e.g. map `low/medium/high` to 0.8/1.0/1.2 or pass
  `severityMagnitude(event.severity)`) instead of the ignored `severity` string.
- `src/farmbench/engine/community.ts:1520` — surface `complaintKinds` in the
  community observation block (same fix as stage 1).
- `src/farmbench/engine/community.ts:193` — consider a per-kind consequence
  table (e.g. runoff → `repairs` debit, trespass → fence-condition write-down)
  if the intent is a taxonomy rather than one standing lever.

## Evidence

- `probes/probe-taxonomy.seed1.out` — six-kind `file_complaint` table, invalid
  kind response, catalog community event list, night event application.
- `probes/probe-recording.seed1.out` — causal night signals per kind.
