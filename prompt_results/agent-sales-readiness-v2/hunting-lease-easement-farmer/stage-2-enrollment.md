# Stage 2 — Enrollment

Intent: enrollment must book cash into `gov_payments` and `other_income` and set `field.enterpriseUse` (`lat.md/land-water#Reconsidered land enterprises`, `lat.md/finance#Ledger`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `enrollLandEnterprise` (`engine/land-enterprises.ts:132-247`), `postLedgerEntry`/`accountBalanceCents` (`:189-205`, `:227`), tool `enroll_land_enterprise` (`tools/registry/land-enterprises.ts:44`).

- Payment is computed from published rate × acres (`:168-170`) and posts `profile.accountId` credit / `cash` debit (`:189-205`); cash is recomputed from the ledger (`:225-228`). The account is **one per kind**: `gov_payments` for easement, `other_income` for hunting lease (`:38,46`). The prompt's "both accounts on each enrollment" is not the implementation (F-01, Low).
- Guards before posting: known kind, field exists, 0 < acres ≤ field.acres, enrollment cap, one active enrollment per field, and no conflicting `enterpriseUse` for cropping-restricting kinds (`:139-167`).
- `field.enterpriseUse` and `enrolledAcres` are set **only** when `profile.restrictsCropping` is true (`:206-218`); a notice is recorded (`:229-239`) and the enrollment is persisted (`:240-243`).

**Verdict:** `works` — cash and named account are real; account mapping differs from the prompt's wording.

**Findings:** F-01.
