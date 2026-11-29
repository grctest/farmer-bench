# Stage 7 — Failure modes and recovery (`lady_beetle`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Rejection | Exact source symbol | Evidence class |
| --- | --- | --- |
| RECORD_CAP_EXCEEDED | `beneficials.ts#releaseBeneficials` (141–143) | source-verified |
| INSUFFICIENT_FUNDS / INSUFFICIENT_INVENTORY | `#releaseBeneficials` (151–163) | source-verified |
| INCOMPATIBLE_BENEFICIAL / UNKNOWN_FIELD / UNKNOWN_PRODUCT | `#releaseBeneficials` (130–136), `field-work.ts` (1356–1357) | source-verified |

## Complete trace

All rejections return unchanged state with specific codes and no ledger/inventory write: wrong field/product, incompatible crop guild, active cap reached, explicit/missing lot shortage, insufficient cash. Expired releases are filtered out of the cap and suppression. The `release_beneficials` tool maps the engine result code through to the agent. Evidence: source-verified; runtime not probed.

No finding for this stage.
