# Findings and fixes — owner-hour conflict

Re-audited against current `src/` on 2026-11-28. Every finding cites a current file/symbol pair with a live-caller chain or a recorded seed-1 probe.

## F2 — Medium: unavailable wage-only call returns `OWNER_CAPABILITY_BLOCKED`, not `CAPACITY_EXCEEDED`

`src/farmbench/tools/registry/finance.ts#record_ancillary_income:1967-1975` returns `OWNER_CAPABILITY_BLOCKED` for `wageOnly && !ownerAvailable` **before** the conflict block at `:2108-2116` that can return `CAPACITY_EXCEEDED`; ledger settlement is at `:2229-2306`, after both. **[source-verified]**

**Live-caller chain:** `finance.ts:1967` ← `ownerAvailableFromState` (`owner-health.ts:41-46`) ← `isOwnerAvailableForWork` (`:21-38`). `lat.md/enterprise-economics.md#Ancillary income:13` already publishes `OWNER_CAPABILITY_BLOCKED`, so this is a prompt-vs-document contract drift rather than an undocumented behavior.

**Impact:** an agent or test expecting `CAPACITY_EXCEEDED` for an injured wage-only call fails; the cash outcome (no posting) is correct.

**Fix:** either return `CAPACITY_EXCEEDED` with `{ownerHours, ownerHoursAvailable: 0, reason: 'owner unavailable'}` from the early block, or publish `OWNER_CAPABILITY_BLOCKED` in the audit expectation and error-model docs. Prefer one refusal code plus a `reason` field.

## F3 — Medium: explicit `ownerHours: 0` lets an unavailable owner settle custom-work cash

`finance.ts:2104-2116` takes `ownerHours` from the call (default `units + offFarmHours`) and refuses only when `ownerHourConflict(ownerHours, 0)` is true. An explicit `ownerHours: 0` makes the conflict false, so execution continues; `grossCents` comes from `units × rateCents` (`ancillary-income.ts#ancillaryIncomeCents:55-69`, `finance.ts:2112-2117`) and posts as `custom_work` credit / `cash` debit (`finance.ts:2229-2304`). **[source-verified] [runtime-probed]**

**Impact:** the "unavailable owner earns nothing" guarantee holds for `offFarmWageCents` but not for custom-work income. A completed harvest work order is still required (`NO_WORK_EVIDENCE` at `:2077-2090`), so this is not free cash, but the owner-hour bound is bypassable by a caller input.

**Fix:** when `!ownerAvailable`, force `ownerHours = 0` and zero both wage and custom-work income (e.g. `recordedCents: 0` with an `OWNER_CAPABILITY_BLOCKED` envelope), or require `ownerHours > 0` for custom work whenever a real owner must perform it.

## F4 — Low: `offFarmWageCents` zero branch is redundant on the live wage-only path

`ancillary-income.ts#offFarmWageCents:98-107` returns 0 when `ownerAvailable === false`, but `finance.ts:1967-1975` already rejects all wage-only calls by an unavailable owner, so the branch only matters for custom-work calls where the wage term is zero anyway. **[source-verified] [runtime-probed]**

**Fix:** keep the defensive branch but document that the tool-level gate is authoritative, or remove the duplicated owner check from the helper and make its contract purely arithmetic.

## Now fixed (removed from open findings)

- **Two divergent owner-availability predicates** — `wellbeing-system.ts#isOwnerUnavailable:424` now returns `!isOwnerAvailableForWork(seam, lifecycle)` from `owner-health.ts`, matching the ancillary gate's `ownerAvailableFromState`. Seed-1 runtime probe confirmed parity for injured and recovered seams. **[committed-artifact d65e9624, 2026-11-28 00:33]**

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F2 | Medium | Unavailable wage-only call uses documented `OWNER_CAPABILITY_BLOCKED`, not prompt's `CAPACITY_EXCEEDED` |
| F3 | Medium | `ownerHours:0` bypass lets unavailable owner settle custom-work cash |
| F4 | Low | `offFarmWageCents` zero branch redundant on the live path |
