# Decision boundary 3 — refuge acres stay advisory

## Prompt requirement

No `refugeAcres` helper may be fabricated to earn an opportunity credit. Refuge acreage must stay an advisory/obligation gate, not become a fabricated reward or score credit.

## Docs read

- `lat.md/marketing-channels.md#Input market read extras#In-transit exposure and refuge terms` (line 123): the refuge share is 20% and the enabling tool is `order_input`; the share is disclosed as "a published obligation the agent must honour when ordering, not a hidden adjustment applied by the sale path".
- `lat.md/crops.md#Orchard and perennial husbandry` (line 142): the score/NAV contract for growing assets.
- `lat.md/scoring.md#NAV and outcomes` (line 9): what a fabricated credit would add.

## Source verified

| Symbol | Location | Behaviour |
|---|---|---|
| `REQUIRED_REFUGE_PCT` | `src/farmbench/engine/input-market.ts:1157` | `0.2`; documented literal synced with `specialty-contracts.REFUGE_REQUIRED_PCT` (also `0.2` at `src/farmbench/engine/specialty-contracts.ts:421`) |
| `REFUGE_ENABLING_TOOL` | `src/farmbench/engine/input-market.ts:1158` | `'order_input'` |
| `refugeRequirementForSeedProduct` | `src/farmbench/engine/input-market.ts:1166` | requirement exists only for a signed contract whose documents (or programme terms) mention refuge |
| `persistedRefugeAcres` | `src/farmbench/engine/input-market.ts:1207` | **largest** refuge acreage across inventory lots, scheduled deliveries and fields |
| `refugeOrderGate` | `src/farmbench/engine/input-market.ts:1252` | fail-closed: `REFUGE_REQUIRED` when no acreage; `REFUGE_SHORTFALL` when below the required share; `OK` when compliant |
| `refugeComplianceMet` | `src/farmbench/engine/specialty-contracts.ts:425` | `refugeAc / totalAc >= requiredPct`; throws on non-finite/negative input |
| refuge attestation args | `src/farmbench/tools/registry/inputs.ts:291-340` | `refugeAcres` / `refugeTotalAcres` read, validated (`refugeAcres ∈ [0, total]`, total `> 0`), passed to the gate |
| refuge persistence | `src/farmbench/tools/registry/inputs.ts:409-412` | accepted values written into the scheduled order's `specialtyIdentity` |
| `get_input_market` | `src/farmbench/tools/registry/market-input-read.ts:32-44` | publishes `refugeTerms.requiredRefugePct` and `enablingTool` |
| planting-side gate | `src/farmbench/tools/registry-work-order-planting.ts:1679-1715` | blocks work-order activation for a refuge-requiring seed without compliance |
| identity gates | `src/farmbench/engine/specialty-contracts.ts:1259-1267` | `specialtyIdentityGates` includes `refuge` as a gate on identity-premium settlement |

### No fabricated helper / no opportunity credit

- A tree-wide grep for `refuge` in `src/farmbench` returns only: `input-market.ts`, `tools/registry/inputs.ts`, `specialty-contracts.ts`, `tools/registry-work-order-planting.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/market-input-read.ts`, and two re-export facades. There is no `refugeAcres` helper, no `refugeCredit`, and no `opportunity`/`PROFIT_OPPORTUNITIES` row that pays for refuge acres.
- `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:26`) has no refuge id; refuge appears only as an obligation gate. No score or NAV term reads refuge acres.

## Runtime observations (seed 1)

State: seed-1 farm with a signed `ip_corn` specialty contract whose `documents` include `'refuge'` (the published programme terms do not include a refuge document by default, so the contract document list is the path that activates the requirement; tests do the same).

| Probe | Result | Evidence class |
|---|---|---|
| `get_input_market {}` | `OK`; `refugeTerms: { requiredRefugePct: 0.2, enablingTool: 'order_input' }` | runtime-probed |
| `order_input` (refuge contract) with no refuge args | `REFUGE_REQUIRED`; data names `programmeId: 'ip_corn'`, `requiredRefugePct: 0.2`, `enablingTool: 'order_input'`; NAV unchanged | runtime-probed |
| `order_input` with `refugeAcres: 5, refugeTotalAcres: 100` | `REFUGE_SHORTFALL`; data `compliant: false`, `requiredRefugePct: 0.2`; NAV unchanged | runtime-probed |
| `order_input` with `refugeAcres: 20, refugeTotalAcres: 100` | `PARTIAL_FILL` (ok); scheduled order carries `specialtyIdentity: { approvedSkuId: 'seed-corn', refugeAcres: 20, refugeTotalAcres: 100, stewardshipAuditPassed: true }`; NAV unchanged after cash↔inventory move | runtime-probed |
| `order_input` again with `refugeAcres: 5, refugeTotalAcres: 100` | `PARTIAL_FILL` (ok) while the order records `refugeCompliant: false`; accepted because the persisted max acreage (20) satisfies the gate (F4) | runtime-probed |

## Boundary assessment

- **Advisory/obligation only.** Refuge acres gate ordering and (via the planting path) planting and identity settlement; they do not add cash, NAV or an opportunity credit. No fabricated `refugeAcres` helper exists.
- **Fail-closed.** Both missing and short refuge attestations return specific domain codes (`REFUGE_REQUIRED`, `REFUGE_SHORTFALL`) and leave state and NAV untouched.
- **Self-attestation is bounded.** The caller supplies `refugeAcres` only as an attestation; it is validated (`0 ≤ acres ≤ total`, finite, total > 0) and persisted on the order, then re-used by the gates. It never converts to a credit.
- **Sticky-max observation (F4).** `persistedRefugeAcres` picks the maximum across all persisted identities. After a compliant 20/100 attestation exists, a later order attesting 5/100 is admitted (the order still records `refugeCompliant: false`); the max is treated as the farm-level refuge evidence. This is not a fabricated number, but the gate is not scoped to the current order/contract. Exact fix in [findings-and-fixes.md](findings-and-fixes.md).

## State changes and score effects

| Action | State change | Cash / NAV |
|---|---|---|
| Order with no refuge | none | 0 / 0 |
| Order with short refuge | none | 0 / 0 |
| Order with adequate refuge | scheduled order + `specialtyIdentity` persisted | cash ↔ inventory swap; NAV 0 |
| Later short order after adequate | new scheduled order (records `refugeCompliant: false`) | NAV 0 |
| `get_input_market` | none | 0 / 0 |

## Docs-to-code parity

`lat.md/marketing-channels.md#In-transit exposure and refuge terms` says the share is 20%, the enabling tool is `order_input`, and the share is an obligation "not a hidden adjustment applied by the sale path". The code matches: `REQUIRED_REFUGE_PCT = 0.2`, `REFUGE_ENABLING_TOOL = 'order_input'`, and no sale-path credit reads refuge acres.
