# 3. Recording

## Scope

`recordNeighbourComplaint`, `applyCommunityComplaintEvents` — do events create
real complaints (state mutation, dedup, settlement)?

## What works (runtime-probed)

- **Engine writer.** `recordNeighbourComplaint`
  (`src/farmbench/engine/community.ts:791`) maps a kind to a debit
  (`complaintStandingDelta`), clamps it through `clampComplaintMagnitude`
  (0.5–1.5), writes a deterministic `ComplaintRecord`, clamps standing 0–100,
  mirrors the applied delta into the reputation graph
  (`recordCommunityReputation`) and increments `neighbour.complaints`. Default
  debit with no detail is −12; with a detail it is the kind band × magnitude.
- **Night consumer.** `applyCommunityComplaintEvents`
  (`community.ts:1729`) runs from the Night pass
  (`src/farmbench/engine/finance/lifecycle-night.ts:16`). On a synthetic seed-1
  night with a waste spill, an erosion field, a queued harvest work order and an
  open `animal_escape` incident it created four notices (`COMPLAINT_ODOUR`,
  `COMPLAINT_RUNOFF`, `COMPLAINT_NOISE`, `COMPLAINT_TRESPASS`), four persisted
  complaint records and four standing docks (creek 50→39 for odour+runoff,
  town 50→46, hansen 50→45).
- **Idempotence.** Re-running the same night is a no-op: same four records,
  same standings and complaint counts. Causal/wildlife/security notices are
  de-duplicated for 7 days (`notice.day > clock.day - 7`); `file_complaint`
  de-duplicates on the deterministic `COMPLAINT-<year>-<day>-<neighbour>-filed-
  <kind>-<magnitude>` id and returns `replayed: true` with
  `appliedStandingDelta: 0` (probed: two identical calls left standing at 44,
  complaint count 1).
- **Response/settlement.** `respond_to_complaint`
  (`src/farmbench/tools/registry/community.ts:1816`) consumes the record and
  notice, debits `repairs` cash (cost = `max(100, debit*100)`; 500 cents for a
  5-point debit), restores `min(12, debit)` standing and writes a
  `COMPLAINT_RESPONDED` notice. A second response returns `UNKNOWN_NOTICE`.
- **History ring.** Per-neighbour records are capped at
  `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR` (64) and projected into
  `complaintChain` for observation.

## What is broken or missing for an AI agent

1. **Noise fires on *completed* work orders.** The noise predicate
   (`community.ts:1294`) is
   `order.status !== 'cancelled' && order.status !== 'completed'`, but the real
   completion literal in `WORK_ORDER_STATUSES` is **`complete`**, not
   `completed`. A completed harvest/till/mow order therefore satisfies the
   predicate for the rest of the season and produces a fresh noise complaint
   every 7 days. Probed: a `status: 'complete'` harvest order produced
   `COMPLAINT_NOISE` on the seed-1 night.
2. **Event-path target selection disagrees with the causal path.**
   `applyCommunityComplaintEvents` picks
   `kind === 'drift' || kind === 'runoff' ? nearestSensitiveNeighbour(next) :
   (next.neighbours ?? [])[0]` (`community.ts:1760`). Causal complaints use
   `complaintTargetForKind`. Result: event-sourced **noise** lands on the first
   neighbour in list order (Hansen farm, 0.8 km) while causal noise lands on the
   town; event odour lands on Hansen while causal odour lands on the creek; and
   event trespass ignores the farm/town filter.
3. **`respond_to_complaint` requires a neighbour id in its schema.**
   `REQUIRED_TOOL_ARGS.respond_to_complaint` (`tools/registry.ts:621`) requires
   `neighbourId|neighbour_id|counterpartyId|counterparty_id`, although the
   primary handle is the `complaintId` the observation/alert hands the agent.
   A call with only `complaintId` fails `VALIDATION_ERROR` (probed); with both
   ids it settles correctly.
4. **Repeat nuisances collapse under a fixed 7-day dedup.** The notice id
   contains the day and the 7-day lookback suppresses a second complaint of the
   same kind; two spills on consecutive days do not compound. (This is the
   documented low caveat in the prompt's post-remediation notes.)
5. **`file_complaint` is one-directional and replay-locked per day** — filing
   the same neighbour/kind/magnitude a second time the same day is a silent
   replay (`appliedStandingDelta: 0`), not a second complaint; an agent must
   vary the magnitude or wait a day to dock again.
6. **Events accepted but days later the event window expires** while its
   complaint stands — fine by design, but there is no attribution link from a
   complaint record back to the event id that caused it (record id is
   `NOTICE-COMPLAINT-<event.id>`, not the event id).

## Fixes (file/symbol level)

- `src/farmbench/engine/community.ts:1294` — replace `'completed'` with
  `'complete'` (and optionally also exclude `'failed'`).
- `src/farmbench/engine/community.ts:1758` — use
  `complaintTargetForKind(next, kind)` for all kinds in the event path so event
  and causal targeting agree.
- `src/farmbench/tools/registry.ts:621` — replace the required neighbour
  alternative for `respond_to_complaint` with `complaintId|complaint_id|
  noticeId`, or drop the requirement; the handler already resolves
  `persistedNeighbourId` from the record/notice.
- `src/farmbench/engine/community.ts:1300` — for noise, gate on a *night-time*
  signal (e.g. work performed after dark) rather than any open order.

## Evidence

- `probes/probe-recording.seed1.out` — four causal notice/record pairs, second
  night no-op, `file_complaint` replay, `respond_to_complaint` (schema failure
  without neighbour, 500c settlement with it, second response
  `UNKNOWN_NOTICE`), completed-order noise trigger.
