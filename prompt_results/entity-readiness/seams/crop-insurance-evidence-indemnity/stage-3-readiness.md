# Stage 3 - Readiness

`cropClaimReadiness` decides whether an indemnity may be considered and names a
specific block reason; it does not know about prevented-planting acres.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Authority | `cropClaimReadiness(policy, yearIndex, day, documentsFiled?)` | source-verified `src/farmbench/engine/insurance-engine.ts:1160-1186` |
| Block reasons | `no_claim`, `late_notice`, `missing_documents`, `adjuster_hold` | source-verified `insurance-engine.ts:1143-1158`, `:1160-1186` |
| Coverage window | `cropPolicyCoversDay` on the claim loss day | source-verified `insurance-engine.ts:1173-1180` |
| Notice | `claimNoticeMet === true` | source-verified `insurance-engine.ts:1181-1182` |
| Documents | `claimDocumentsComplete === true` AND `documentsFiled !== false` | source-verified `insurance-engine.ts:1183-1185` |
| Hold | `day >= adjusterHoldUntilDay` | source-verified `insurance-engine.ts:1186-1191` |
| Night caller | `insuranceSettlementNight` passes the derived document read | source-verified `finance/insurance-night.ts:310-316` |
| Filing caller | `report_crop_loss` returns readiness after persisting | source-verified `tools/registry/insurance.ts:641-646` |
| PP awareness | none - the readiness input carries no prevented-planting acres | source-verified `insurance-engine.ts:1160-1186` |

## Trace

`report_crop_loss` persists the claim fields, then returns
`cropClaimReadiness(reported, yearIndex, day)` (`insurance.ts:641-646`). At day
365 Night, `insuranceSettlementNight` calls it with the state-derived
`claimDocumentsFiledForCrop` (`insurance-night.ts:310-316`); a not-ready policy
is stamped `settledYear` with zero cents and emits an `INSURANCE_CLAIM_BLOCKED`
notice plus an authoritative denial (`:317-340`).

## Gates

- Exposed: **pass** - engine authority used by both callers.
- Reachable: **pass** - requires a prior claim filing.
- Executed: **pass** - pure decision consumed at settlement.
- Effective: **partial** - readiness is evidence-based, but it treats a policy
  as fully planted: it has no input for acres already indemnified through
  prevented planting, so a policy with a PP payment is still "ready" for a
  full-acre crop-loss indemnity (F1).
- Observable: **pass** - specific reason and denial notice.
- Durable: **pass** - the settlement stamp is persisted.

## API-shape note (F3)

`documentsFiled` is optional and only blocks when explicitly `false`, while
`policy.claimDocumentsComplete` is a value the caller supplied at report time.
Current callers pass the derived value, so the chain is evidence-based today,
but a future caller that omits the argument falls back to the caller
attestation instead of filed state.
