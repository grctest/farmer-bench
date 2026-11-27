# Stage 7 — Refusal code

The prompt expects `CAPACITY_EXCEEDED` with no cash posted when the owner is unavailable; this stage records the actual source-level behavior.

## Intent (docs)

`lat.md/error-model.md` defines structured refusal codes for rejected actions.

## Source-verified codes

- **Wage-only, unavailable owner:** `tools/registry/finance.ts:1959-1968` returns `OWNER_CAPABILITY_BLOCKED` with reason "an ill or injured owner cannot perform off-farm wage work" before any cap, wage or ledger code runs. No cash is posted — correct — but the code is **not** `CAPACITY_EXCEEDED` as the prompt expects.
- **Custom-work, hours beyond budget:** `finance.ts:2095-2106` returns `CAPACITY_EXCEEDED` with `{ownerHours, ownerHoursAvailable}` before settlement.
- **Custom-work, explicit `ownerHours: 0` while unavailable:** no conflict, so the call continues to the ledger at `:2229-2306` and can post cash.
- Other earlier refusals (`NO_OFFER`, `LICENCE_REQUIRED`, `NO_WORK_EVIDENCE`) are independent of owner state.

## Verdict

**Partially functional.** No cash is posted for the blocked wage call, but the observable code differs from the audit's expected one; a runtime probe would report `OWNER_CAPABILITY_BLOCKED`, not `CAPACITY_EXCEEDED`. This is recorded as a finding rather than silently assumed.
