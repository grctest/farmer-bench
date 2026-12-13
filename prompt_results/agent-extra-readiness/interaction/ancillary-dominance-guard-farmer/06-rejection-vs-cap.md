# Stage 6 - Rejection vs cap: is a cap ever misclassified as a rejection?

## Design intent

A capped call is an accepted, truncated settlement - not a refusal - and must not feed the failure/strike counter
(`lat.md/error-model.md`; prompt suspicion).

## What the code does

- The capped path returns `code: 'OK'` (`src/farmbench/tools/registry/finance.ts:2931-2948`, `:3093-3120`).
- The dispatcher classifies the envelope after invocation:
  `ok = status === 'ok' || 'queued' || 'partial'` (`src/farmbench/runner/dispatcher.ts:1612-1620`), where `status = toolStatusForCode(code)`
  (`src/farmbench/tools/registry-types.ts:435-453`). `OK` is an accepted code, so `ok` is true and the failure count for that tool+args is **cleared**
  (`dispatcher.ts:1619-1620`).
- Rejection codes do count: `CAPACITY_EXCEEDED` is a canonical error code (`src/farmbench/tools/tool-codes.ts:181`) and `NO_WORK_EVIDENCE` is a domain rejection
  (`:807`), so both map to `rejected` and increment `failureCounts`.

## What works

No cap is misclassified as a rejection. Three capped calls with identical args cannot lock the agent out; they reset the counter.

## What is broken or missing

- The *owner-hour* bound returns `CAPACITY_EXCEEDED` (`finance.ts:2774-2782`), which is a rejection and does count toward a strike; an agent that repeatedly asks for an oversized job could lock that exact call for the phase even though the cause is a capacity bound, not malformed input. This is a genuine rejection under the current taxonomy, but it is the one "cap-like" rejection in this area.
- `accept_custom_job`'s own `CAPACITY_EXCEEDED` (`custom-job-market.ts:380-389`) is the same case.

## How to fix

If oversized-hour requests should not burn strikes, give them an informational code (e.g. a non-rejection `CAPACITY_EXCEEDED` variant) or exclude capacity-bound codes from the strike counter in `dispatcher.ts:1612-1620`. Otherwise document the strike behavior in `lat.md/error-model.md`.

## Runtime status

Not re-probed.
