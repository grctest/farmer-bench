# Stage 2 — Release action and cost (`lady_beetle`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| cost = max(1, round(acres * 1800)) | beneficials.ts#releaseBeneficials (lines 157-160) | source-verified | pass |
| cap uses active releases only | beneficials.ts#isActiveBeneficialRelease | source-verified | pass |
| rejected release posts no cash/inventory | beneficials.ts#releaseBeneficials early returns | source-verified | pass |
| lotId option not forwarded by tool | field-work.ts#release_beneficials (lines 1300-1316) | source-verified | gap |

## Complete trace

- **Public tool / schema:** `release_beneficials` (field_work, M/A/E); generated closed schema admits `fieldId`/`field_id`, `beneficialId`/`beneficial_id`. [source-verified]
- **Handler:** validates `isBeneficialId`, calls `releaseBeneficials(state, fieldId, beneficialId, state.clock)` and returns `costCents` plus a `cropRelevantBeneficialSuppression` read; it does **not** forward `lotId` (finding B-F2). [source-verified]
- **Mutation:** cap from active releases only; optional inventory lot decremented once; `crop_protection`/`cash` ledger posted; field.beneficials gains a dated record with a unique id. [source-verified]
- **Price:** 1800c **per acre**, not a flat 1800c (finding B-F1). [source-verified]

## Findings on this stage

**B-F1 — [Medium] Published 1,800c price is per acre, not a flat release cost**

**Evidence (source-verified).** `beneficials.ts#BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre = 1800` and `releaseBeneficials` line 157-160 computes `costCents = Math.max(1, Math.round(field.acres * profile.costCentsPerAcre))`. A 40-acre release posts 72,000c, while the entity description says "1,800c". The engine result carries the authoritative `costCents`.

**Exact fix.** Expose/quote the per-acre basis in the release tool result and any economics readout, and reconcile the entity description to "1,800c per acre"; do not change the engine math.

**Regression — positive.** A 1-acre soybean field posts exactly 1,800c and returns costCents 1800.

**Regression — negative.** A 0-acre or unknown field returns UNKNOWN_FIELD / validation failure and posts no cash or inventory.

**B-F2 — [Low] Public release tool cannot select a specific input lot**

**Evidence (source-verified).** `releaseBeneficials` accepts `options.lotId` (beneficials.ts lines 105-111, 145-153), but the `field-work.ts#release_beneficials` handler (lines 1300-1316) never forwards it. It always auto-consumes the first matching `beneficial:lady_beetle` lot. Cash and inventory still settle, so this is friction, not a dead loop.

**Exact fix.** Forward `stringArgAny(input, "lotId", "lot_id")` into a fourth `options` argument of `releaseBeneficials` in the field-work handler.

**Regression — positive.** Specifying an explicit lotId consumes exactly that lot by one unit and returns lotId in the result.

**Regression — negative.** An absent or mismatched lotId returns INSUFFICIENT_INVENTORY with no ledger post.


## Evidence accounting

- Source-verified: direct reads of current `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `tools/registry/field-work.ts`, `tick.ts`, `state/invariants.ts` and `lat.md/precision-agronomy.md`.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` biological-control remediation entry is dated context only.
- Historical: stale "suppression is read-only / live path dead" claim retained in `verification.md` as resolved.
