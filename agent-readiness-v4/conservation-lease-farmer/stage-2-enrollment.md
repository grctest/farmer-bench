# Stage 2 — Enrollment (v4)

**Works now.** `enroll_land_enterprise` (`src/farmbench/tools/registry/land-enterprises.ts:18-47`) forwards `fieldId`/`field_id`, `kind`, `acres` to `enrollLandEnterprise` (`src/farmbench/engine/land-enterprises.ts:115-224`). Payment is a real balanced posting: credit `gov_payments`/`other_income`, debit `cash`, then `finance.cashCents` reset from `accountBalanceCents` (`:172-205`). Guards are correct: unknown kind → `UNKNOWN_PRODUCT`, unknown field → `UNKNOWN_FIELD`, bad acres → `VALIDATION_ERROR`, duplicate field → `PRECONDITION_FAILED` (`:123-150`). `expiresYearIndex: clock.yearIndex` (`:162`) — CL-05 fixed. The enrollment is bounded by `FOUNDATION_BOUNDS.maxLandEnrollments` (`:131`) and validated by `assertLandEnterpriseState` (`src/farmbench/engine/state/invariants-extra.ts:1246`).

**Still-open.** CL-01: the success payload carries `{enrollment, amountCents}` but no published band (the helper at `land-enterprises.ts:36` is unused); the agent cannot see why $65/ac vs $25/ac was chosen from the tool surface. CL-07: the one-field seed-1 opening prevents holding both enterprise kinds.

**Fix.** Add `data.band` on success and `data.validKinds` on failure in the registry handler; see `findings-and-fixes.md#CL-01` and `#CL-07`.
