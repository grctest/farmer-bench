# Stage 5 - Coordination: does `notifyPollinators` change the outcome?

Verdict: **PARTIAL** - the notice has real consequence, but it is not a timing or legality control.

## Evidence

- `notifyPollinators` (`sprayer-hygiene.ts` 775-810) records a bounded
  `PollinatorNoticeRecord` (field, apiary id, year, day) in the sprayer-hygiene
  state; it costs nothing and is capped at `MAX_POLLINATOR_NOTICES` (12,
  line 35).
- `pollinatorNoticeActive` (`sprayer-hygiene.ts` 867-884) is true for the same
  field, same year and within `POLLINATOR_NOTICE_VALID_DAYS` (30, line 47).
- At the spray-drift roll, `coordinated` suppresses the health loss entirely
  (`bees.ts` 1226-1255).
- At contract settlement, `coordinated` removes the 25% beekeeper fee dock
  (`beekeeperFallout`, `apiary-quality.ts` 1009-1026; `bees.ts` 1707-1749).

So the notice is **not** a no-op: it changes colony damage and the contract fee.

## What is broken for an agent

1. The notice does not change spray timing or legality: the application label
   gate never reads it (`work-order-label-checks.ts` 174-175), so a coordinated
   spray is still refused when the label says so, and an uncoordinated one is
   still allowed. The agent cannot "coordinate first" to unlock a legal window.
2. The notice is field-wide and takes any `apiaryId` string without checking
   that an apiary exists or is near the field (`sprayer-hygiene.ts` 775-810).
   One notice therefore protects every colony in the apiary for 30 days.
3. In the apiary tick, `coordinated` is computed from `targetFieldId = seam
   field ?? spray field` (`bees.ts` 1205-1209), so a notice on the hive field
   also suppresses drift from a spray on a different field.

## Fix

- Treat the notice as a pre-spray prerequisite in the label gate (a warning or
  a required field in the spray booking), and scope it to the sprayed field
  and the colonies within drift distance.
