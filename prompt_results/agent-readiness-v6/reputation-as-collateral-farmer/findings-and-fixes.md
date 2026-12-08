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
- Re-verified: `consultation.ts:400-411` (fee multiplier only for `specialistId === 'vet'` at `:402-407`), standing readouts `:1531-1567` (source-verified). Fix assessment: Valid as written, with one scope caveat - only specialists that have a published counterparty key can be priced this way (`vet`, `nutritionist`, `agronomist`); `accountant`, `lawyer` and `union_rep` have no standing readout or `COUNTERPARTY` key, so they should stay at 1 (or gain a key deliberately). `reputationServiceFeeMultiplier` already guarantees neutral 50 -> exactly 1 (`reputation.ts:127-129`).

## Medium - REP-02: contract-default appeal is unconditionally granted and clears default memory

- Severity: **Medium**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` (`const granted = true` at line 279); `src/farmbench/engine/marketing-contracts.ts#restoreDefaultReputation` (lines 195-218).
- Why: a blacklisted buyer can be restored deterministically after paying 25,000c and supplying an evidence string. The seeded `reviewDraw` is computed but never decides `granted`, and `restoreDefaultReputation` both adds reputation and decrements the persisted default counter. This makes the default memory clearable by the caller rather than durable across seasons.
- Exact fix: make `granted` depend on a documented, seeded review outcome (or a persisted eligibility/severity rule), and only call `restoreDefaultReputation` when granted. Do not decrement `defaults` for a denied appeal; keep the blacklist until a granted review.
- Positive regression: recorded default plus corroborated evidence plus a granted draw restores exactly one default counter and reputation points once.
- Negative regression: recorded default plus weak evidence or a denied draw leaves `defaults`, score and blacklist unchanged while still charging the published filing fee only where documented.
- Re-verified: `market-channels.ts:279` (`const granted = true`; `draw` computed at `:265-278` and only echoed at `:378`), `marketing-contracts.ts:195-218` (source-verified).
- Improved fix: prefer the persisted eligibility/severity rule over a seeded draw. `marketing-contracts.ts:169-172` documents that "a seeded draw never decides the outcome", so making `granted` depend on the draw would contradict the stated design. Also gate the whole restoration on a real default record: `restoreDefaultReputation` calls `adjustReputation` before checking `record.defaults` (`:200-208`), so an appeal currently adds reputation even when the counterparty has no recorded default. Regression: appeal a blacklisted buyer with zero recorded defaults -> no reputation gain and no default decrement.

---

## New findings (enhancement pass)

### NEW-01 (Medium, source-verified) - Appeal evidence is not tied to the buyer or the default

- **File/symbol:** `src/farmbench/engine/marketing-contracts.ts#appealEvidenceSatisfied`
  (:174-189); `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`
  (:224-256).
- **Why:** the evidence gate accepts any non-empty evidence string plus *any* of: a
  `buyer_default:` application (no buyer match), a `safety_inspection_done:` application, a
  `SAFETY_INSPECTION_DONE` notice, or a filed force-majeure record. None is keyed to the appealed
  buyer, so buyer A's blacklist can be cleared with buyer B's default marker or an unrelated
  inspection. Combined with REP-02 (unconditional grant) and `restoreDefaultReputation`, this
  makes the persisted default memory clearable with evidence that does not concern it.
- **Exact fix:** pass the buyer id into the evidence check and require a marker that resolves to
  that buyer (the `buyer_default:<contractId>` marker at `marketing-contracts.ts:151-153` can be
  resolved through the contract's buyer) or corroborate the supplied evidence type against that
  buyer's persisted default; record the evidence type on the appeal.
- **Positive regression:** buyer A is blacklisted; a `buyer_default` marker for a contract of
  buyer B does not satisfy A's appeal, while A's own contract marker plus evidence does.
- **Negative regression:** a real default marker for A plus a filed force-majeure record still
  grants exactly once and clears exactly one default.

---

## Enhancement pass summary

| Finding | Disposition |
|---------|-------------|
| REP-01 | Confirmed (source-verified); fix valid with a specialist-key caveat |
| REP-02 | Confirmed (source-verified); fix improved (persisted rule preferred, gate on defaults > 0) |
| NEW-01 | New Medium - appeal evidence not bound to the buyer/default |

Counts: confirmed 2, corrected 0, invalidated 0, new 1.
