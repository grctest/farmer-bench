# 06 — Rejection vs cap

Stage: distinguish a genuine rejection from a cap; confirm a cap is not misclassified as a rejection that increments a strike counter.

## Contract

`lat.md/error-model.md#Tool result codes` maps handler codes onto agent-visible `ok`/`queued`/`partial`/`rejected`/`error` via `src/farmbench/tools/registry-types.ts#toolStatusForCode`. `lat.md/enterprise-economics.md#Ancillary income` promises the capped call returns `OK` and reports the capped amount in `data`. `lat.md/tools.md` documents the three-strike lock on identical failing calls.

## What works

- Capped `record_ancillary_income` returned `code: 'OK'` on call 1 (partial record) and on calls 2–4 (zero record), with `cappedCents`, `dominanceTripped`, `dominanceBlocked`, `phaseCapCents` in `data` (`runtime-probed`).
- Dispatcher accounting treats `OK` as success: `failureCounts` stayed empty and `lockedCalls` stayed empty across four identical capped calls (`runtime-probed`; counter update at `src/farmbench/runner/dispatcher.ts:1740-1746`, `toolStatusForCode` in `src/farmbench/tools/registry-types.ts`).
- Genuine rejections stay rejections: `NO_OFFER` (unknown offer id), `CAPACITY_EXCEEDED` (owner hours), `NO_WORK_EVIDENCE` (no completed harvest order), `UNKNOWN_NEIGHBOUR`, `LICENCE_REQUIRED`, `ALREADY_SETTLED` and `ALREADY_ACCEPTED` are all non-OK statuses and do increment the failure count (`source-verified` + `runtime-probed` for `NO_OFFER` and `CAPACITY_EXCEEDED`).
- `accept_custom_job` slotted the capped job into the same seam and returned `OK`; a repeated accept returned `ALREADY_ACCEPTED` (a genuine rejection), not a cap (`runtime-probed`).

## What is broken or missing

1. **`dominanceTripped` is easy to mistake for a rejection.** On the first capped call `dominanceTripped: true` while `dominanceBlocked: false` and the status is `ok`; on subsequent calls `dominanceTripped: true, dominanceBlocked: true` and the status is still `ok`. The names do not say "capped", and a model could treat `dominanceTripped` as an error flag. There is no explicit `outcome: 'capped' | 'blocked' | 'settled'` field.
2. **A `CAPACITY_EXCEEDED` refusal from owner hours is a rejection and can lock out; it is adjacent to the cap in the same tool.** Repeating a 13-hour wage request three times triggers `LIMIT_REACHED`, which is correct for a real refusal but easy to conflate with the cap path. Providing an explicit `reason: 'cap' | 'owner_hours' | 'offer'` on the envelope would keep them distinguishable.

## Fix

- Rename / supplement the response fields in `record_ancillary_income` with an explicit `settlement: 'settled' | 'capped' | 'blocked_by_cap'`, keeping `cappedCents` as the authoritative signal.
- Keep `CAPACITY_EXCEEDED` for owner-hour refusals and publish `reason: 'owner_hours'` in its `data` (it already carries `ownerHours`, `ownerHoursAvailable`; add the label).

## Evidence

- `runtime-probed`: capped calls 1–4 → `code: 'OK'`, `failureCounts` size 0, `lockedCalls` size 0, `cashCents` 10,000,000 → 10,006,000.
- `runtime-probed`: repeated unknown offer → `NO_OFFER` (failures 1), `NO_OFFER` (2), then `LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`.
- `runtime-probed`: 20-hour wage → `CAPACITY_EXCEEDED` `{ownerHours: 20, ownerHoursAvailable: 12}`, no cash change.
