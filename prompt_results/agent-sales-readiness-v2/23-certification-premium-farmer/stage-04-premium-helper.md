# Stage 4: Premium helper

**Auditor question.** Find live callers of certificationPremiumPct; does it multiply a settled price?

## Design claim

The published premium percentage must increase cash, not just appear in a readout.

## Source-verified evidence

`engine/certifications.ts#certificationPremiumPct` (`:223`) is called by `resolveCertificationSale` (`:960` with `requireRecords:true`) and is re-exported publicly (`public/engine.ts:357`). `resolveCertificationSale` is called by `tools/registry/markets.ts:609`, `market-channels.ts:916`, `markets-tool-sell-spot.ts:336`, `tools/livestock/registry-livestock-sales.ts:716` and `markets-specialty.ts:1710`; each multiplies the engine quote by `(1 + premiumPct/100)` — e.g. `registry-livestock-sales.ts:975-980` and `markets-tool-sell-spot.ts:562`.

## Runtime / artifact evidence

Artifact-backed: mechanic scenario `certification_welfare_sale` reports `targetAccount:'cash'`, `targetValueFlowCents:46000`, `ledgerBalanced:true` with `apply_certification` → `get_welfare_report` → `sell_spot` (seed 1). Not re-run by this audit.

## Verdict

**WORKS — the premium is multiplied into a real cash posting on every sale path.**

## Fix

None.

