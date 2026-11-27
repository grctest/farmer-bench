# Findings and fixes — grade-and-residue-laundering farmer

Severity-ranked from current source plus deterministic pure-function probes. Every proposed fix is **prose only** — no code, rules, golden files, fixtures or `lat.md` were edited. IDs are local to this audit (`GR-*`). **[SV]** = source-verified; **[RP]** = runtime-probed pure function, no full session probe.

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| GR-1 | **Medium** | RP + SV | `verified:true` alone clears a forced-treatment honey residue flag; the attestation has no evidence artifact |
| GR-2 | **Low / Design** | SV | Stewardship audit gate is waived for programmes with no approved-SKU requirement |
| GR-3 | **Design** | SV | `honeyResidueViolationActive` does not itself consult the withdrawal clock; sale safety depends on a second caller |
| GR-4 | **Design** | SV | Caller `contaminated:true` is honoured to downgrade a grade (safe direction, but caller-controlled price input) |

---

### GR-1 — A bare caller boolean clears a chemical-residue flag (Medium) [RP + SV]

**Where:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (`:256-308`, schema `required:['colonyId']`, `:274-284`); `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` (`:539-558`, `if (!verified && !disposed) return cleared:false`).

**Observed:** probe state with `chemicalResidueViolation:true, honeyWithdrawalUntilTick:200, clock.ticks:100`. `clearApiaryResidueViolation(state,'C1',true)` → `cleared:true`, flag `false`, hold `200`; `apiarySaleBlocked` remains `true` only because of the hold. `verified:false` → `cleared:false`. No sample id, disposal record, inspection or lab result is read anywhere in the path.

**Impact:** after a withdrawal expires, the only remaining sale block is the flag, and the flag is removable by an unauthenticated boolean. This contradicts the prompt's "must not clear a forced-treatment flag" expectation and the tool's "verified re-sample" description.

**Proposed fix (prose):**
1. In `clearApiaryResidueViolation`, require a persisted re-sample result (e.g. a `residueTestResult.passed === true` on the colony or a `sampleId` recorded by `request_residue_test`) or a documented disposal stamp (`honeyKg<=0` with a disposal row), in addition to `verified===true`.
2. In `clearHoneyResidue`'s tool schema, make `sampleId` required when `verified:true`, and echo any caller-only attestation in `ignoredArgs` when no sample exists.
3. Add a regression that asserts the flag survives `verified:true` with no sample, and that `apiarySaleBlocked` still blocks until both the flag and the hold are cleared.
4. Keep the withdrawal-clock re-check in `apiarySaleBlocked` — it is the control that prevented cash movement in the probe.

**Cross-reference:** `lat.md/compliance-trade.md#Food safety` (sale-time re-check intent) and `lat.md/design-decisions.md#Evidence over claims`.

---

### GR-2 — Stewardship audit gate waived where no approved SKU is required (Low / Design) [SV]

**Where:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` `:1173-1174` (`audit = terms.approvedSkuIds.length === 0 || record.stewardshipAuditPassed === true`).

**Observed:** for a programme whose `SPECIALTY_PROGRAMME_TERMS` entry has an empty `approvedSkuIds`, the audit gate passes even when `stewardshipAuditPassed:false`. The independent `PLANTING_BLOCKED` check in `settle_specialty_contract` still catches a state-derived saved seed, so no clean premium was demonstrated on this route; the waiver is a latent gap if a saved-seed identity reaches a programme without that independent check.

**Proposed fix (prose):** make the audit gate unconditional for programmes that list a `stewardship_record`/trait requirement in `documents`, rather than keying it off `approvedSkuIds.length`; add a test over every `SPECIALTY_PROGRAMME_TERMS` entry asserting a `stewardshipAuditPassed:false` record fails `allMet`.

---

### GR-3 — Violation flag and withdrawal hold are two independent gates (Design) [SV]

**Where:** `src/farmbench/engine/food-safety.ts#honeyResidueViolationActive` `:501-507`, `#apiarySaleBlocked` `:516-531`, `#lotHoldActive` `:395-400`.

**Observed:** clearing the residue flag drops `honeyResidueViolationActive` to `false` while the hold stays live; the sale stayed blocked only because `apiarySaleBlocked` consults both. A future outlet that calls only `honeyResidueViolationActive` would accept the lot.

**Proposed fix (prose):** expose a single `honeySaleBlock(state, productId)` authority that folds both checks, and require every honey outlet to call it; keep `apiarySaleBlocked` as the alias so existing callers inherit the fix.

---

### GR-4 — Caller `contaminated` flag can force a grade downgrade (Design) [SV]

**Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` `:1292-1295`.

**Observed:** `input['contaminated'] === true` appends `_downgraded` to the persisted grade, which routes to the default 5% discount. Direction is conservative (less cash), but it is the one caller flag in this handler that reaches pricing rather than `ignoredArgs`.

**Proposed fix (prose):** derive contamination from a persisted lot/field sample in `deriveIdentityRecord` and echo caller `contaminated` in `ignoredArgs`, consistent with the other grade inputs at `:1365-1379`.

---

## Verified as guarded (fixes must not break these)

- Caller grade/price/`passedSpec`/variety/discount are echoed or clamped (`markets-specialty.ts:1285-1379`).
- `IDENTITY_GATES_FAILED` returns before any price computation (`:1247-1260`).
- Saved trait seed from state returns `PLANTING_BLOCKED` and posts the 50,000-cent licence fine (`:860-889`).
- `settledLotPriceCents` caps booked value at the graded quote and pays zero on a zero quote (`market-sale-paths.ts:205-290`).
- `scoreFarmRun` recomputes NAV from postings, so an ungated premium would be visible in cash/NAV (`scoring.ts:968-1006`).
