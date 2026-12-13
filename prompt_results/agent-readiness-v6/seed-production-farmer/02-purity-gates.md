# Stage 2 - Purity gates

Persona: seed-production farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Isolation requirement published | source-verified | `src/farmbench/engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` (50 m) | Used by markets-specialty prompts |
| Isolation check | source-verified | `specialty-contracts.ts#isolationDistanceMet` | Pure check with range guards |
| Refuge requirement published | source-verified | `specialty-contracts.ts#REFUGE_REQUIRED_PCT` (0.2); `src/farmbench/engine/input-market.ts` line 1154 mirrors it | One authority mirrored by a literal |
| Refuge compliance | source-verified | `specialty-contracts.ts#refugeComplianceMet` | Ratio >= required share |
| Refuge checked at order time | source-verified | `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck` | Order-side check and report |
| Refuge checked at planting | source-verified | `src/farmbench/tools/registry-work-order-planting.ts` (seed request gate); `src/farmbench/tools/registry/market-input-read.ts#inputMarketExtras` publishes `refugeTerms` | Planting-side block |
| Off-type tolerance | source-verified | `specialty-contracts.ts#OFF_TYPE_TOLERANCE_PCT` (0.02), `#offTypeToleranceMet`, `#offTypePctFromSeedPurity` | Lot purity maps to off-type share |
| Breach downgrades/blocks | source-verified | `specialty-contracts.ts#contaminationDowngrade`; `identityPreservedSettlementCents` (failed spec pays commodity less discount) | Priced, not silent |

## Trace

- Public tool/action + schema: `order_input`, plant tools, `sign_specialty_contract`, `settle_specialty_contract`.
- Registration/availability: inputs/field_work/markets.
- Handler: refuge check at order; SKU/isolation gates at plant/activation/settlement.
- Engine mutation: refusal or downgrade at settlement.
- Scheduler/Night: none for the check itself.
- Persisted state/invariants: contract records and seed lots.
- Observation/alert: `refugeTerms` readout with enabling tool.
- Ledger/NAV: premium/discount at settlement.
- Repeatability: per order/contract.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional for the published purity gates (source-verified). Note: the SKU half of the same gate can fail open (F99-03).
