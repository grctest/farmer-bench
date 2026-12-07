# Input supplier stages 4-5: spatial interaction and reputation consequences

## Stage 4 - Spatial and setback interaction

Input purchases read the supplier's persisted standing, not a caller label (`src/farmbench/engine/input-market.ts:685`-`689`). The supplier has no `distance_km`, `bearing`, `sensitive_crop` or `water_body` fields; those belong to neighbours (`lat.md/community-welfare.md:13`). There is no documented spatial seam for an input purchase, so the gate is not applicable beyond "reads persisted standing".

Verdict: **fully functional** (not applicable spatial seam; standing read is state-derived).

## Stage 5 - Reputation consequences

| Key | Writer | Evidence | Class |
| --- | --- | --- | --- |
| `input_supplier:<id>` | `recordInputSupplierStanding` | `src/farmbench/engine/reputation.ts:377` | source-verified |
| `input_supplier` (legacy) | same writer mirrors the delta | `src/farmbench/engine/reputation.ts:394` | source-verified |
| credit | `withSupplierSettlementStanding` once per order | `src/farmbench/engine/input-supplier-standing.ts:24` | source-verified |
| debit | `cancelInputOrder` docks once | `src/farmbench/engine/input-market.ts:461` | source-verified |

A later interaction reads the updated standing through `getInputSupplierReputationScore` (`src/farmbench/engine/input-market.ts:686`). The settlement marker prevents a re-delivered order from earning a second bump (`src/farmbench/engine/input-supplier-standing.ts:31`).

Verdict: **fully functional**, with a Low finding (INS-02) about the dual-key mirror.
