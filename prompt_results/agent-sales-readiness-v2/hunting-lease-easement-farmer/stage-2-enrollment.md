# Stage 2 — Enrollment

**Stage verdict: works; doc mismatch.** **Evidence: source-verified.**

Intent: `lat.md/finance.md#Ledger`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` enrolling each kind; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source posts `profile.accountId` credit / `cash` debit once per enrollment (`:189-205`): `gov_payments` for easement, `other_income` for lease — not both accounts per enrollment (F-01).
- Source symbols inspected: `engine/land-enterprises.ts#enrollLandEnterprise` (`:132-247`), `#LAND_ENTERPRISES` (`:33-50`); `tools/registry/land-enterprises.ts:23`.

Cash is real and the account is named; only the prompt's dual-account premise is wrong.
