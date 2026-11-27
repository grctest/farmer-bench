# Stage 7 — Refusal code

## Question

Does `record_ancillary_income` return `CAPACITY_EXCEEDED` and post no cash when the owner is unavailable?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:11` says a capped/loss-making job posts real cash and returns `OK`, implying a genuinely conflicting job should *not* return `OK`. `lat.md/tool-domains.md#Result codes:19-23` says tool codes normalize into one vocabulary and `toolStatusForCode` derives `rejected`. `lat.md/error-model.md#Tool result codes:13-19` distinguishes domain rejections from harness faults. `src/farmbench/tools/tool-codes.ts:116` registers `CAPACITY_EXCEEDED`; `src/farmbench/engine/wellbeing-system.ts:304-309` says an unavailable owner cannot be booked.

## Observed `--seed 1` refusal envelope

Injected injury seam (`unavailable:true`, severity 2, recovery 21 nights):

```json
{"code":"CAPACITY_EXCEEDED","ok":false,"ownerHours":7,"ownerHoursAvailable":0}
```

Ledger before and after are identical: `cashCents:10,000,000`, ledger `cash:10,000,000`, `custom_work:0`, `ancillary.incomeCents:0`, `notices:0`. The dispatcher envelope's `ok:false` and `code` are the agent-visible rejection. Two over-hours cases on a healthy owner produce the same code with `ownerHoursAvailable:12` (stage 3).

## What works

- The refusal path is `src/farmbench/tools/registry/finance.ts#record_ancillary_income:1812-1823`, returning the original `state` object unchanged, so no ledger entry is posted and no `ancillary` seam is created. `src/farmbench/tools/tool-codes.ts:116` and `#DOMAIN_REJECTION_CODES:422-475` classify `CAPACITY_EXCEEDED` as a well-formed domain refusal; `src/farmbench/tools/registry-types.ts#toolStatusForCode` surfaces it as `rejected` rather than `error`.
- The payload is actionable: the agent learns both requested and available hours (`finance.ts:1821`) without a second probe.
- The rejection is idempotency-safe: `src/farmbench/runner/dispatcher.ts#invokeTool:1308-1400` invokes the handler and records the envelope with the unchanged state, so a retry after recovery is a fresh call, not a replayed stale result.
- A unit test pins the explicit-hours variant (`tests/unit/engine/wave-i-certifications-programs.test.ts:434-438`).

## What is broken or missing for an AI agent

- **The `ill` case returns `OK`, not `CAPACITY_EXCEEDED`.** Probe `illLifecycle.result` is `OK` with `recordedCents:6000` and cash +6000c even though `isOwnerUnavailable(undefined, {status:'ill'})` is true and the observation marks the owner unavailable. A server-side lifecycle state that blocks field work does not block settlement (finding F1).
- **The tool description does not advertise the code.** `finance.ts:1721-1722` mentions only cap truncation and `NO_OFFER`, so a planning agent has no documented reason to expect a capacity refusal before it tries.
- **No targeted regression for the unavailable case.** The existing test covers `ownerHours:20` on a healthy owner; no test in `tests/unit/**` injects `ownerLifecycle.status:'ill'` or an unavailable injury seam into `record_ancillary_income` (grep over `tests/unit` for `CAPACITY_EXCEEDED` + `record_ancillary_income` finds only the healthy over-hours case).
- **The code is a naked string literal at the handler site.** `finance.ts:1820` returns `'CAPACITY_EXCEEDED'` rather than a shared constant, so `tool-codes.ts` registration and handler text can drift without a compile error.

## Fix

1. Compute `ownerAvailable` via `isOwnerUnavailable(seam, lifecycle)` (`finance.ts:1806`) so the ill case takes the same refusal branch; add the missing `--seed 1` regression asserting `CAPACITY_EXCEEDED` and zero ledger delta for both unavailable states.
2. Add owner hours, injury and `CAPACITY_EXCEEDED` to the tool description at `finance.ts:1721-1722` and to the `offFarm` observation view.
3. Export a `CAPACITY_EXCEEDED` code constant from `src/farmbench/tools/tool-codes.ts` and use it at `finance.ts:1820` and in any test assertion, keeping the canonical vocabulary single-sourced.

## Evidence citations

`src/farmbench/tools/registry/finance.ts#record_ancillary_income:1806-1823`, `:1714-1722`; `src/farmbench/tools/tool-codes.ts:116,422-475`; `src/farmbench/tools/registry-types.ts#toolStatusForCode`; `src/farmbench/runner/dispatcher.ts#invokeTool:1308-1400`; `tests/unit/engine/wave-i-certifications-programs.test.ts:434-438`; `--seed 1` probes `injured.result/after`, `illLifecycle.result/after`, `hourConflictExplicit`; `lat.md/tool-domains.md#Result codes:19-23`, `lat.md/error-model.md#Tool result codes:13-19`.
