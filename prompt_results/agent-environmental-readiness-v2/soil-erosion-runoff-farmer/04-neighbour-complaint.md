# Stage 4 - Neighbour water-quality complaint

Is the externality surfaced as a complaint that changes community standing?

## What works

- `COMMUNITY_COMPLAINT_KINDS` includes `runoff`
  (`src/farmbench/engine/community.ts:121-129`), and
  `recordNeighbourComplaint` applies a bounded standing debit and increments
  the complaint count (`community.ts:650-678`, magnitude band 0.5-1.5 at
  `173-198`). `source-verified`.
- Night causal signals derive a runoff complaint from real state: any field
  with `erosionLossKgHa > 25`, or manure-runoff compliance violations
  (`community.ts:1055-1083`), applied once per Night with a seven-day
  recurrence guard (`community.ts:1474-1509`). `source-verified`.
- The complaint appears in the observation's `complaintChain`
  (`community.ts:1215-1312`) and can be answered with `respond_to_complaint`,
  which consumes the notice, pays a mitigation cost and restores standing
  (`src/farmbench/tools/registry/community.ts:1748-1858`). `source-verified`.

## Gaps

- **The complaint threshold sits below the erosion model's floor for
  conventional and reduced tillage.** With slope 1%, 900 mm rain and full
  cover/residue, protection bottoms at 0.05, so the rate is
  `2000 x 0.32 x 1.125 x 0.05 = 36 kg/ha` for conventional - above the 25
  threshold with maximum cover. Reduced tillage is `36 x 0.7 = 25.2`, still
  above. Only strip-till (18) and no-till (9) clear it
  (`soil.ts:1232-1246`, `tillage-policy.ts:23-60`,
  `community.ts:1072-1074`). Cover choice cannot avoid the complaint.
  `source-verified` arithmetic; runtime frequency not re-probed.
- **It complains from an annual rate, not from an event.** The signal reads
  the stored annual erosion rate on every Night, so a week with no runoff
  still files a runoff complaint. `source-verified`.
- **Mitigation cannot keep up.** `respond_to_complaint` restores
  `min(12, |complaintStandingDelta(kind)|)` standing
  (`registry/community.ts:1830`) while a magnitude-1.5 runoff complaint can
  debit more than 12 (`community.ts:192-198`), and a new complaint can recur
  every seven days. Paid responses therefore slow but do not stop the slide
  to the standing floor. `source-verified`.
- The response is a cash sink, not a fix: it never changes tillage, cover or
  erosion state (`registry/community.ts:1823-1856`). `source-verified`.

## Agent consequence

The externality is surfaced and standing-affecting, but the agent is punished
weekly for a rate it can only lower by switching to strip/no-till, and paying
to answer the complaint is not a stable strategy.
