# Stage 2 — Enrollment

Does enrollment book cash into `gov_payments` and `other_income` and set `field.enterpriseUse`?

**Result: works (with a partial-commitment caveat).**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Easement posts to `gov_payments`; hunting lease to `other_income` | `profile.accountId` in enrollment ledger | src/farmbench/engine/land-enterprises.ts:68, 77, 229-246 | source-verified |
| Cash credited by the posted ledger balance | `accountBalanceCents` | src/farmbench/engine/land-enterprises.ts:270-272 | source-verified |
| `enterpriseUse` set only when committed acres exhaust the field | commitment branch | src/farmbench/engine/land-enterprises.ts:247-263 | source-verified |
| Duplicate active enrollment on the same field refused | precondition | src/farmbench/engine/land-enterprises.ts:188-195 | source-verified |
| Enrollment tool exposed with schema | `enroll_land_enterprise` | src/farmbench/tools/registry/land-enterprises.ts:19-63 | source-verified |

## Trace notes

Enrollment posts the annual payment immediately to the correct named account and records the enrollment. `enterpriseUse` is set to `conservation_easement` only when `croppingAcresForLandEnterprise` reaches zero; a partial enrollment sets `enrolledAcres` but leaves `enterpriseUse` undefined (see Stage 3 and F67-2).
