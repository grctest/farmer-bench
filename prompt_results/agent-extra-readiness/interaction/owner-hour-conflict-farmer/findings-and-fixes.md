# Findings and fixes — owner-hour conflict

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain. No runtime probe was run (bun unavailable); see [README.md](README.md).

## F1 — High: two divergent owner-availability predicates on different live paths

**File/symbol pairs:** `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable:418-424` treats `lifecycle.status === 'ill'` and `seam.unavailable === true` as blocking with **no** remaining-days check; its live callers are `scheduler/index.ts:279,800,1887`, `tools/registry-work-order-activation.ts:266`, `tools/registry/labor.ts:562,830` and `runner/scripted.ts:708`. The ancillary gate instead uses `src/farmbench/engine/owner-health.ts#ownerAvailableFromState:41-46` → `isOwnerAvailableForWork:21-38`, which clears `ill` when `illnessDaysRemaining === 0` (`:28-32`) and injury when `recoveryDaysRemaining === 0` (`:34-36`), and also blocks `retired`/`deceased` (`:25-26`).

**Impact:** for a recovered-but-still-flagged owner the scheduler refuses work while `record_ancillary_income` accepts it; conversely `isOwnerUnavailable` ignores retirement/death. The prompt's named symbol is not the live ancillary gate, so a trace that assumes it is will report the wrong contract.

**Fix:** make `isOwnerUnavailable` delegate to `!isOwnerAvailableForWork(seam, lifecycle)` in `owner-health.ts` (single authority), update the import sites in scheduler/labor/work-order activation/scripted driver to use it, and add a parity test over all lifecycle statuses and remaining-day values.

## F2 — High: unavailable wage-only calls return `OWNER_CAPABILITY_BLOCKED`, not `CAPACITY_EXCEEDED`

**File/symbol:** `src/farmbench/tools/registry/finance.ts#record_ancillary_income:1959-1968` returns `OWNER_CAPABILITY_BLOCKED` for `wageOnly && !ownerAvailable` **before** the conflict block at `:2095-2106` that can return `CAPACITY_EXCEEDED`. No ledger write occurs (`:2229-2306` is after both).

**Impact:** an agent following `lat.md/error-model.md` and the expected code contract cannot distinguish "owner incapable" from "hours exceeded", and a test asserting `CAPACITY_EXCEEDED` for an injured wage-only call would fail. The cash outcome is correct; the code contract is not.

**Fix:** either return `CAPACITY_EXCEEDED` with `{ownerHours, ownerHoursAvailable: 0, reason:'owner unavailable'}` from the early block, or publish `OWNER_CAPABILITY_BLOCKED` in the tool description and error-model docs and update the audit expectation. Prefer a single refusal code plus a `reason` field.

## F3 — Medium: explicit `ownerHours: 0` lets an unavailable owner settle custom-work cash

**File/symbol:** `finance.ts:2094-2106` takes `ownerHours` from the call (default `units + offFarmHours`) and refuses only when `ownerHourConflict(ownerHours, 0)` is true. An explicit `ownerHours: 0` makes the conflict false, so execution continues; `grossCents` is built from `units × rateCents` (`ancillary-income.ts#ancillaryIncomeCents:55-69`, `finance.ts:2112-2117`) and posted as `custom_work` credit / `cash` debit (`finance.ts:2229-2304`).

**Impact:** the "unavailable owner earns nothing" guarantee holds for `offFarmWageCents` but not for custom-work income. A completed harvest work order is still required (`NO_WORK_EVIDENCE` at `:2077-2090`), so this is not free cash, but the owner-hour bound can be bypassed by a caller input.

**Fix:** when `!ownerAvailable`, force `ownerHours = 0` and zero both the wage and custom-work income (e.g. `recordedCents = 0` with an `OWNER_CAPABILITY_BLOCKED` envelope), or require `ownerHours > 0` for custom work whenever a real owner must perform it.

## F4 — Low: `offFarmWageCents` zero branch is unreachable on the live wage-only path

**File/symbol:** `ancillary-income.ts#offFarmWageCents:98-107` returns 0 when `ownerAvailable === false`, but `finance.ts:1959-1968` already rejects all wage-only calls by an unavailable owner, so the branch only matters for custom-work calls where the wage term is zero anyway.

**Fix:** keep the defensive branch but document that the tool-level gate is authoritative, or remove the duplicated owner check from the helper and make its contract purely arithmetic.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `isOwnerUnavailable` and `ownerAvailableFromState` disagree; ancillary uses the latter |
| F2 | High | Unavailable wage-only call returns `OWNER_CAPABILITY_BLOCKED`, not `CAPACITY_EXCEEDED` |
| F3 | Medium | `ownerHours: 0` bypass lets unavailable owner settle custom-work cash |
| F4 | Low | `offFarmWageCents` zero branch redundant on the live path |
