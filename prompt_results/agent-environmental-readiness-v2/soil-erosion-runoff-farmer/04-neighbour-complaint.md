# Stage 4 - Neighbour water-quality complaint

## What works (source-verified)

- `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` (lines
  123-130) is the closed six-kind set (`drift`, `odour`, `runoff`, `noise`,
  `trespass`, `crop_damage`); `complaintKindForNoticeCode` and
  `isComplaintNoticeCode` map notices to kinds (lines 701-722).
- The Night complaint path is causal, not a coin flip:
  `causalComplaintSignals` (lines 1259-1314) raises a `runoff` signal when any
  field has `erosionLossKgHa > 25` or a `manure_runoff` compliance violation
  (lines 1275-1286). Magnitude is bounded
  (`min(1.5, 0.6 + 0.2 * count)`, line 1284). `applyCommunityComplaintEvents`
  (lines 1638-1737) files it on the Night pass
  (`src/farmbench/engine/finance/lifecycle-night.ts`, line 19) with a 7-day
  per-kind cooldown (lines 1700-1706).
- `recordNeighbourComplaint` (lines 788-852) docks standing through
  `complaintStandingDelta` (lines 191-198): `12 x band x magnitude`, with the
  runoff band 0.6 (`src/farmbench/engine/events-breadth.ts`, line 47), so one
  field at magnitude 0.8 docks 6 points and five fields dock 11. Standing is
  clamped 0..100 (lines 1173-1180) and mirrored into the reputation graph.
- The `runoff` complaint targets the nearest sensitive neighbour -
  beekeeper, water body, sensitive crop or town within the drift radius
  (`nearestSensitiveNeighbour`, lines 1148-1166; `complaintTargetForKind`,
  lines 1210-1232).
- Responding is a tool action: `respond_to_complaint`
  (`src/farmbench/tools/registry/community.ts`, lines 1770-1899) consumes the
  notice/record, charges `max(100, debit*100)` cents, restores `min(12, debit)`
  standing and appends a `COMPLAINT_RESPONDED` notice.
- Standing is priced: `communityStandingMultiplier` (sale) 0.95-1.05 and
  `communityTermsMultiplier` (purchase) 0.95-1.05 (community.ts lines 144-155,
  applied in registry/community.ts lines 176-186).

## Gaps for an agent

- **The 25 kg/ha threshold is below the reachable minimum of any managed
  field**, so the runoff complaint fires every 7 days regardless of
  conservation. Best case (slope 1%, rain 900 mm, cover 0.8, residue >= 4,000,
  no-till 0.25) is 2,000 x 0.32 x 1.125 x 0.19 x 0.25 = 34.2 kg/ha/yr > 25.
  The threshold therefore does not discriminate bare from conserved ground,
  and combined with the bare-ground exemption it rewards not managing a field
  (High - H2).
- The signal carries only a count and a magnitude: neither the complaint notice
  nor `ComplaintDetail` says which field or cause drove it (`ComplaintDetail`,
  community.ts lines 606-613, has no `cause` or field id), and erosion-driven
  runoff and manure-runoff violations share one kind and magnitude formula
  (Low - L2).
- **Responding can re-arm the complaint.** The 7-day cooldown reads the
  `COMPLAINT_RUNOFF` notice (community.ts lines 1700-1706), and
  `respond_to_complaint` deletes that notice and its record
  (registry/community.ts lines 1867-1869; community.ts lines 671-695). With a
  permanent signal, the next Night files again - response turns a weekly debit
  into a nightly one (Medium - M7).
- The agent is not shown proximity to the threshold or which neighbour is at
  risk before the complaint fires; the alert is only the resulting notice
  (Low, folded into L2/L5).

## Verdict

**Exposed and standing-affecting**: the externality is real and has a priced
social consequence with a working response tool. The threshold calibration
makes it non-responsive to the agent's erosion decisions, which is the main
weakness.
