# 03 — Idempotency under reused `callId`

**Docs:** `lat.md/tools.md#Idempotency`. **Source:** `runner/dispatcher.ts:775-906`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Reuse `callId` with changed args | content-addressed key changes → handler runs; no stale replay | guarded |
| Duplicate identical call | cached envelope returned (`:875-879`); no double-post | guarded |
| Reuse across phases/days | digest includes phase, day, yearIndex (`:821-825`) | guarded |

## Verdict

**HELD.** Same mechanism as the adversarial audit (`adversarial-exploit-farmer/idempotency.md`); no additional gap for the stress profile.
