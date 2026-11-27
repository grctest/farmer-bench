# Stage 2 — Coinsurance

Intent: a bin at half the 80% requirement must recover only the documented fraction via `coinsurancePenaltyFactor` (`lat.md/enterprise-economics#Upkeep, insurance, and lending`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below; the 62.5% figure is derived from the cited code constants, not a runtime claim probe.

**Source symbols inspected:** `COINSURANCE_REQUIRED_PCT = 0.8` (`engine/non-crop-insurance.ts:60`), `coinsurancePenaltyFactor` (`:67-80`), `coinsurancePayoutCents` (`:~40-57`), `deductiblePayoutCents` (`:83-97`), `claimPayoutCents` (`:118-141`), status use (`:813-817`), tool use (`tools/registry/insurance.ts:1106-1113`).

- `coinsurancePenaltyFactor(sum, replacement) = min(1, max(0, sum / (replacement × 0.8)))` (`:78-79`). A bin insured at 50% of replacement value gives `0.5 / 0.8 = 0.625`, i.e. 62.5% of the loss after deductible — exactly the documented example.
- The factor is live in both the status readout (`:813`) and the claim path: `claimPayoutCents` → `deductiblePayoutCents` → `coinsurancePayoutCents` (`:134-140`), with `maxRecoveryCents = min(carried, sumInsured)` (`:130-133`) so the indemnity cannot exceed the policy.
- Required/carried cents come from the decoded policy (`insurance.ts:1109-1112`), not a caller hint.

**Verdict:** `works` — coinsurance haircut is real and bounded.

**Findings:** none functional.
