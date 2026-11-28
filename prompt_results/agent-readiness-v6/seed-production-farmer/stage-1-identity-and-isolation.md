# Stage 1 — Identity and isolation — seed-production farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | seed input / specialty tools | `tools/registry/inputs.ts#inputsToolEntries`, `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | single registrations | source-verified |
| Effective | approved SKU | `engine/specialty-contracts.ts#isApprovedSeedSku`, `#seedSkuGateMet` | SKU normalization and approved-id list live | source-verified |
| Executed | activation gate | `tools/registry-work-order-activation.ts:676-690` | `seedSkuGateMet` checked at plant activation | source-verified |
| Effective | isolation | `engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` (50 m), `markets-specialty.ts:765-775` | distance `>=` 50 m gate live | source-verified |

## Trace

- **Exposed / reachable:** a seed SKU resolves through planting with SKU and isolation gates.
- **Executed / effective:** `isApprovedSeedSku` normalizes `seed-corn_early` and checks the signed programme's approved list.
- **Settled / repeatable:** gate is state-derived; no runtime replay.

## Gaps

- SP-03 (Low): `seedSkuGateMet` returns true when no programme id is supplied — covered in stage 4.

## Verdict rationale

Identity/isolation gates are live and source-verified; "functional" is qualified as source-only and by the SP-03 bypass.
