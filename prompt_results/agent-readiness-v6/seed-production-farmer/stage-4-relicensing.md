# Stage 4 — Relicensing — seed-production farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `relicense_seed` | `tools/registry/inputs.ts:496-498` | single registration, action `relicense_seed` | source-verified |
| Reachable | enabling tool | `tools/registry-work-order-planting.ts:883` | returned with `LICENSE_REQUIRED` refusal | source-verified |
| Effective | state-derived quote | `engine/specialty-contracts.ts#seedSkuGateMet`, `#isApprovedSeedSku` | quote/approval from state | source-verified |
| Reachable | gate bypass | `seedSkuGateMet:592-594` | returns true with no programme id (SP-03) | source-verified |

## Trace

- **Exposed / reachable:** relicensing is a registered, reachable action offered as the recovery path from a licence refusal.
- **Executed / effective:** approval derives from signed programme state; caller prices are not trusted.
- **Observable:** `LICENSE_REQUIRED` refusal names `relicense_seed`.
- **Settled / repeatable:** no runtime replay.

## Gaps

- SP-03 (Low): no-programme SKU-gate bypass; make gate activation explicit.

## Verdict rationale

Relicensing is live and reachable; the SKU-gate default keeps it partial.
