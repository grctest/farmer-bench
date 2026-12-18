# Stage 6 - Pricing and reputation

**Gate (Effective):** `feeCentsPerHive = max(1, round(7750 x bidFactor))` with `bidFactor = 0.9 + uniform x 0.2`; the calibrated fee (not the catalog 5,000) is the live price and `calibratedPollinationFeeCentsPerHive` is the consumer; the price cannot be caller-supplied; hive value 25,000c is respected; standing 50 or `buyerChannelGate` cannot bypass the posted fee.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Live fee formula | `feeCentsPerHive = Math.max(1, Math.round(calibratedPollinationFeeCentsPerHive() * bidFactor))`, `bidFactor = 0.9 + uniform(seed,'apiary',yearIndex,'pollination-bid',0) * 0.2` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:168-175`) | source-verified |
| Calibrated midpoint is 7,750 | `pollinationContractCentsPerHive: {min: 6500, max: 9000}` and `calibratedPollinationFeeCentsPerHive()` rounds the midpoint (`src/farmbench/engine/calibrated-livestock.ts:505-516`, `:550-557`) | source-verified |
| Catalog 5,000 is legacy | `pollination_fee_cents_per_colony: 5000` (`src/farmbench/catalog/data/apiary/apiary.json:9`); its README calls it legacy/superseded (`src/farmbench/catalog/data/apiary/README.md:9`); no engine consumer (only the catalog schema mentions it) | source-verified |
| Caller cannot set the fee | `accept_contract` reads only `offerId`, `hiveCount`, `fieldId`, `cropId` (`registry-apiary-contracts.ts:346-350`); the fee is recomputed from state/seed at `:168-175` and copied at `:486` | source-verified |
| No price-like provider argument reaches the handler | The exported `manage_bees` schema has no `feeCentsPerHive`/`priceCentsPerHive` key; `cancelFeeCents` is admitted but never read (`registry-apiary-contracts.ts:255-345`) | runtime-probed (pure schema export) / source-verified |
| Hive value 25,000c is respected | `establish` debits `hive_value_cents` (25,000) and values the colony at health-scaled 25,000 (`src/farmbench/tools/livestock/registry-livestock-bees.ts:292-337`; `src/farmbench/engine/bees.ts:1550-1557`); the contract fee (6,975-8,525) sits below one hive's value | source-verified |
| Standing does not change the fee | `pollinationOffers` reads no neighbour/reputation standing; the bid factor is seed/year only (`registry-apiary-contracts.ts:168-175`) | source-verified |
| `buyerChannelGate` does not touch contracts | Its only production callers are honey sale paths (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1123`); it gates honey pounds, not pollination fees (`src/farmbench/engine/apiary-quality.ts:1015-1045`) | source-verified |
| The risk label reprices the fee | `feeFactor` multiplies `settlementRiskFactor`, which is 0.85 for every acceptable field offer (`src/farmbench/engine/bees.ts:1780-1787`) | source-verified |
| Acceptance affordability contradicts the posting | Accept refuses when `cash < feeDepositCents` (`registry-apiary-contracts.ts:470-480`) as if paying, then posts cash **debit** / `custom_work` **credit**, which increases cash and income (`:520-540`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=offers` / `accept_contract` (`offerId`, `hiveCount`, `fieldId?`, `cropId?`).
- **Registration and availability predicate:** `manage_bees`, `M/A/E`, no state gate (`src/farmbench/tools/livestock/apiary.ts:40-52`).
- **Handler:** `pollinationOffers` prices, `accept_contract` persists (`registry-apiary-contracts.ts:59-208`, `:346-578`).
- **Engine mutation:** contract fee fields, seams, deposit posting.
- **Scheduler/Night caller:** settlement recomputes the delivered factor at `endDay` Night (`src/farmbench/engine/bees.ts:1703-1951`).
- **Persisted state and invariants:** `feeCentsPerHive`, `feeDepositCents`, `feeFactor`, `settlementRiskFactor`, `settlementCents`; the invariant re-derives settlement from the persisted factor (`src/farmbench/engine/state/invariants-livestock.ts:822-847`).
- **Observation/alert:** offer fee; settled contract publishes `calibratedFeeBandCentsPerHive`, `calibratedFeeMidpointCentsPerHive`, `feeFactor`, `settlementRiskFactor`, `deliveryBasis`.
- **Ledger/NAV settlement:** deposit and final leg (`registry-apiary-contracts.ts:520-540`; `src/farmbench/engine/bees.ts:1910-1951`).
- **Exact source symbols:** `calibratedPollinationFeeCentsPerHive`, `CALIBRATED_APIARY`, `bidFactor`, `pollinationSettlementRiskFactor`, `buyerChannelGate`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The live offer price is exactly the calibrated 7,750c midpoint shaped by the seeded 0.9-1.1 bid factor, the legacy 5,000c catalog value is dead, and no caller-supplied fee or channel/standing gate can move it; hive acquisition value is the published 25,000c. What fails is what the posted fee means: the settlement factor is a stale projection that is always 0.85 for accepted field offers, so the quoted fee is never paid in full (BEE-H5); and the acceptance path treats the deposit as an outflow for affordability while posting it as an inflow (BEE-C1).
