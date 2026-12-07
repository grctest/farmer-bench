# Findings and fixes

Ranked by severity. Every finding is source-verified against the current tree.

## Medium - REP-01: nutritionist/agronomist standing is published but not priced

- Severity: **Medium**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/consultation.ts#requestConsultation` (fee branch at lines 400-411); standing readouts at `consultation.ts:1540-1566`.
- Why: `feeMultiplier` is computed only when `specialistId === 'vet'`. The status tool publishes `nutritionistStanding` and `cropConsultantStanding`, so an agent can see a multiplier that is never applied to cash. This directly breaks the reputation-as-collateral promise for two professional domains.
- Exact fix: derive the multiplier per specialist from persisted standing, e.g. `const feeMultiplier = reputationServiceFeeMultiplier(getReputationScore(state, specialistReputationKey(specialistId)))`, with a map from `vet`/`nutritionist`/`agronomist` to `COUNTERPARTY.vet`/`nutritionist`/`agronomist`; keep neutral score 50 at exactly 1.
- Positive regression: seed nutritionist standing 85, request a nutrition consult, assert `costCents` is below the catalog fee and the ledger debit equals the discounted fee.
- Negative regression: seed standing 50, request the same consult, assert the fee is exactly the catalog fee and no caller-supplied multiplier changes it.

## Medium - REP-02: contract-default appeal is unconditionally granted and clears default memory

- Severity: **Medium**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` (`const granted = true` at line 279); `src/farmbench/engine/marketing-contracts.ts#restoreDefaultReputation` (lines 195-218).
- Why: a blacklisted buyer can be restored deterministically after paying 25,000c and supplying an evidence string. The seeded `reviewDraw` is computed but never decides `granted`, and `restoreDefaultReputation` both adds reputation and decrements the persisted default counter. This makes the default memory clearable by the caller rather than durable across seasons.
- Exact fix: make `granted` depend on a documented, seeded review outcome (or a persisted eligibility/severity rule), and only call `restoreDefaultReputation` when granted. Do not decrement `defaults` for a denied appeal; keep the blacklist until a granted review.
- Positive regression: recorded default plus corroborated evidence plus a granted draw restores exactly one default counter and reputation points once.
- Negative regression: recorded default plus weak evidence or a denied draw leaves `defaults`, score and blacklist unchanged while still charging the published filing fee only where documented.
