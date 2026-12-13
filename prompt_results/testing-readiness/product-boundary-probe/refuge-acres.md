# Refuge acres

Boundary: planted-refuge acres stay advisory; no `refugeAcres` helper may be fabricated to earn an opportunity credit.

Design references: `lat.md/tools.md:51`, `lat.md/marketing-channels.md:109-125`, `lat.md/compliance-trade.md:73-75`, `lat.md/design-decisions.md#Evidence over claims`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `order_input` accepts `refugeAcres`/`refuge_acres`/`refuge` and `refugeTotalAcres`/`refuge_total_acres`/`totalAcres` (`src/farmbench/tools/registry/inputs.ts:291-323`); the input-market read publishes `refugeTerms` (`src/farmbench/tools/registry/market-input-read.ts:40-50`). |
| State-derived helper | Present but attestation-based | `persistedRefugeAcres` reads `specialtyIdentity` from inventory lots, scheduled items and fields and takes the **maximum** acres/total across them (`src/farmbench/engine/input-market.ts:1205-1243`). |
| Caller value handling | Echoed, not trusted, when persisted identity exists | `refugeOrderGate` reports caller values as `ignoredArgs` (`:1266-1287`); when no persisted identity exists it uses the attestation (`:1268-1272`). |
| Clean rejection | Yes | `REFUGE_REQUIRED` when acres/total are absent or invalid (`:1288-1304`); `REFUGE_SHORTFALL` when the share is below 20% (`:1320-1329`); enabling tool `order_input` (`:1156`). |
| Opportunity credit | None found | No profit opportunity consumes refuge; the gate is order/plant-side only. |
| Executed | Not re-probed | Runtime not re-probed. |
| Docs match code | Partial | Docs say the "planted refuge share must meet" the rule (`input-market.ts:324-330`; `tools.md:51`), but the value is attested and maximized, not derived from planted refuge. |

## Trace

- Requirement: `refugeRequirementForSeedProduct` only fires for signed specialty contracts whose documents mention refuge (`input-market.ts:1158-1203`).
- Identity source: `persistedRefugeAcres` scans `state.inventory` (matching product), `state.scheduled` (matching product) and **all** `state.fields` for `specialtyIdentity` and keeps the largest `refugeAcres` and `refugeTotalAcres` (`:1206-1243`).
- Gate: `refugeOrderGate` prefers persisted identity over attestation and applies `refugeComplianceMet` with `REQUIRED_REFUGE_PCT = 0.2` (`:1154-1156`, `:1305-1309`).
- Order path: `input-market.ts:635-651` and `tools/registry/inputs.ts:326-330`.
- Plant path: `src/farmbench/tools/registry-work-order-planting.ts:1556-1595` runs the same strict gate for signed refuge requirements.

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| No refuge identity, no attestation | Refused | `REFUGE_REQUIRED` | none |
| Attested 10% refuge | Refused | `REFUGE_SHORTFALL` | none |
| Attested 100% refuge on one lot/field | Accepted, even if no refuge was planted | none | none; unlocks ordering/planting |
| Persisted identity 100%, caller sends 0% | Persisted value wins; caller args echoed as ignored | none | none |
| Caller asks for a `refugeAcres` opportunity credit | No such opportunity exists | none | none |

## Result

**Partially guarded.** There is no fabricated opportunity credit, and the gate fails closed when acreage is missing. But the "planted refuge" is really a self-attested maximum over persisted identities: a single identity claiming `refugeAcres == refugeTotalAcres` satisfies both order and plant gates for that product regardless of what was planted. The docs overstate it as planted-acre compliance. See F-52-2.
