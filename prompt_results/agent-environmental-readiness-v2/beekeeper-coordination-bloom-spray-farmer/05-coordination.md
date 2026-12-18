# Stage 5 - Coordination

Evidence: source-verified unless labelled. No runtime probe was run.

## What works

- `notifyPollinators(state, fieldId, apiaryId, clock)` is dispatched from
  `manage_sprayer action=notify`
  (`src/farmbench/tools/registry/sprayer-hygiene.ts` lines 142-173) and appends a
  persisted `PollinatorNoticeRecord` (`src/farmbench/engine/sprayer-hygiene.ts`
  lines 76-82, 771-801), capped at `MAX_POLLINATOR_NOTICES` (line 34) and valid
  for `POLLINATOR_NOTICE_VALID_DAYS` 30 (line 46).
- `pollinatorNoticeActive` (lines 863-878) is read by the apiary drift tick
  (`src/farmbench/engine/bees.ts` lines 1193-1195 and 1745-1747), by the honey
  harvest efficacy penalty (`src/farmbench/engine/crop-operations.ts` lines
  1072-1087) and by the spray booking result
  (`src/farmbench/tools/registry-work-orders.ts` lines 2326-2330). The notice is
  persisted state, not a transient flag, and it really suppresses drift health
  loss and the contract fee dock - coordination is **not** notice-only.
- The new pollinator-certification gate is real: a pollinator-friendly enrolment
  now requires a completed spray ticket with buffer >=
  `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` 15, a stop rule and a confirmed read-back,
  or habitat work (`src/farmbench/engine/certifications.ts` lines 371-397 and
  490-516).
- Expiry is displayed on the dashboard's sprayer desk
  (`src/_elysia/app/src/sessions/observation.ts` lines 2717-2733).

## What is broken

- **Wrong field for the notice.** In the drift tick, `targetFieldId =
  seam?.fieldId ?? sprayFieldId` is used for `pollinatorNoticeActive` and for the
  bloom check (`bees.ts` lines 1191-1195, 1234-1238). For a placed hive the notice
  for the sprayed field is ignored and a notice for the hive's field is used
  instead (High H2).
- **The notice cannot unlock the spray.** The label gate never consults it, and
  strict mode hard-blocks `POLLINATOR` (High H1; see stage 2).
- **Free, field-wide and condition-free.** `costCents: 0`, no bloom/hive/product
  requirement, `apiaryId` unvalidated and unused, protection covers every colony
  on the field for 30 days (Medium M2, still present). There is no beekeeper
  acknowledgement or response and no standing credit for coordinating.
- **Lifetime cap, no pruning.** Notices are only appended; expired notices keep
  the 12-slot cap full forever, and duplicate same-field/day notices can burn it
  at once (`sprayer-hygiene.ts` lines 34, 782, 797). `assertSprayerHygieneState`
  does not validate notices (`src/farmbench/engine/state/invariants-extra.ts`
  lines 1804-1846) (Medium N4).
- **Notice state is barely observable.** `manage_sprayer status` returns only a
  count (`registry/sprayer-hygiene.ts` lines 242-243); the observation and
  `get_apiary_quality` show nothing per field; there is no expiry alert
  (`sprayer-hygiene.ts#sprayerHygieneAlerts` lines 926-973) (Medium N5).
- **A registered sprayer machine is a prerequisite** for a beekeeper notice
  (`hygieneFor` must exist); the starting fleet includes `sprayer_pull_60ft`, so
  it is reachable, but the coupling is unexplained and makes a pure apiary run
  depend on sprayer ownership.

## Fix

Use the sprayed field for notice lookup in the drift tick; price and condition the
notice (fee, bloom or hive presence, valid `apiaryId`, colony scope, low-drift
ticket); prune expired notices before the cap check; publish per-notice state in
`manage_sprayer status`, `get_apiary_quality` and `get_spray_stop_status`; and let
an active notice clear the `POLLINATOR` label cut if coordination is meant to
change the outcome.

## Verdict

**Functional, persisted and consequential - but scoped and wired wrong.** The
notice is a real state mutation that suppresses real damage; it is not a
coordination model yet.
