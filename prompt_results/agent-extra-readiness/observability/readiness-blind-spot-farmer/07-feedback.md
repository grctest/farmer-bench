# Stage 7 - Feedback

**Question:** after the chore, does readiness update so the agent can confirm
resolution?

**Verdict: PARTIAL.** State does update and the next observation recomputes,
but the mismatch between what was named and what was done makes confirmation
ambiguous, and one path can report success without resolution (M5, M6, H1).

## Design-doc expectations

- `lat.md/tools.md` (Observations): the observation is rebuilt per round and
  trimmed to the context window, so a settled chore should be reflected next
  round.
- `lat.md/community-welfare.md#Animal care`: care is "recorded, aged, and
  checked against welfare expectations" - the ledger is the feedback source.

## Evidence

- `recordCareTask` stamps `lastFed*`, `lastWaterCheck*`, `lastBedding*`,
  `lastVet*`, `lastInspection*`, `lastShear*` and appends a bounded record
  (`MAX_CARE_TASK_RECORDS` = 20) at care.ts:542-578.
- `husbandry_task` returns `care: careStatus(next, ...)` on success
  (animal-care.ts:860-870).
- `buildObservation` recomputes `herdCare` from `careStatus` every round
  (observe-views.ts:4762-4821); nothing caches it across state changes.
- Idempotency: a same-phase repeat returns `PRECONDITION_FAILED`
  (animal-care.ts:536-547); a later-phase repeat stamps the ledger but grants no
  second health credit (`alreadyPaidToday`, care.ts:536-539, 583-589).

## What works

- Resolution is visible: after `feed`, the `feed` reason clears; after
  `bedding`, `bedding` and `pen_cleaning_due` clear; after `inspect`,
  `inspection` clears.
- The tool result itself carries the post-action status, so the agent does not
  need a second read.

## What is broken or missing

- **Named id != acted id.** The row says `inspection`, the agent sends
  `inspect`; the returned `care.reasons` says `inspection` again until it
  clears. There is no acknowledgment that the two spellings are the same chore
  (H1).
- **Success without resolution.** A short ration lot leaves
  `feed_reserve_empty` in the returned status while the code is `OK` (M5).
- **Duty feedback diverges.** `husbandry_task` does not record a standing-duty
  completion, so a rostered duty's overdue alert persists after the chore
  (workforce.ts:527-585, M6).
- **Generic nightly notice.** `CARE_OVERDUE` has no task or tool, so it cannot
  confirm what was done or what remains (M4).
- **Truncation can hide the update.** Under prompt/tool-result pressure the
  readiness section may be dropped entirely, so the agent sees no feedback even
  though state changed (M7).

## Fix

Return a per-reason resolution delta (`cleared`, `remaining`, `nextDue`) from
the same mapping used to publish the row, and clear matching duties from the
care entry point. See [findings-and-fixes.md](findings-and-fixes.md) H1, M4-M7.
