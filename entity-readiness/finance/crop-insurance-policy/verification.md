# Verification — crop insurance policy

## Method

Source-first; read `lat.md/*.md` (non-test) + root `README.md`/`CHANGELOG.md`; verified citations with `grep -w`/`grep -n` against `src/farmbench`. No `bun test`, full check chain, dispatcher probe or live provider. No source/test/catalog/config/`lat.md/`/`plan-prompt/` modification.

## Symbol/tool verification

| Cited | Result | Evidence |
|---|---|---|
| `createInsurancePolicy`, `indemnityCents`, `preventedPlantingCents` | present | `engine/insurance-engine.ts:108,191,202` |
| `insuranceBillingNight`, `insuranceSettlementNight` | present | `engine/finance/insurance-night.ts:60,121` |
| `RMA_INSURANCE_DEADLINES`, `cropClaimReadiness`, `settleDuePreventedPlanting`, `coverageVoidForFilings` | present | `insurance-engine.ts:22,693,311,739` |
| `enroll_insurance`, `get_insurance_status`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `file_acreage_report` | one registration each | `grep -n "name: '<tool>'"` |
| `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE` | present | `engine/lender.ts:650,663` |
| `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`/`validateToolArgs`/`normalizeToolArgKeys`/`invokeTool`/`buildObservation` | present | as in operating-line pack |
| `runTick`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` | present | `tick.ts:80`, `ledger.ts:141`, `scoring.ts`, `state/invariants.ts` |

## Trace completion

Registry → schema → availability → dispatcher → handler → `insurance-engine.ts`/`insurance-night.ts` → `observe.ts` → `ledger.ts`/`scoring.ts` → `state/invariants.ts` traversed. Gaps: F-01, F-12, F-09 (cross-cutting only).

## Claims not made

No runtime success, no profit figure, no second-year persistence assertion. Reference/changelog statements are **committed-artifact**/**historical** only.
