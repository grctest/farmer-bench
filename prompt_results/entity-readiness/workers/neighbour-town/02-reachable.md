# Stage 2 — Discovery and interaction (gate: Reachable)

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites,
phase locks, capacity, inventory, cash, certifications and enabling tools let a
correct agent arrive without hidden state or caller-forged values.
**Stakeholder stages covered:** §3.2 Discovery and interaction.

## Evidence matrix

| Check | Exact source evidence | Class |
|---|---|---|
| Discovery tool is provider-reachable | `registry/community.ts#get_community` (order 84, `phase:'*'`) and `#get_reputation` (order 83, `phase:'*'`), no `available`/`prerequisite` gate; admitted via `registry.ts#isAgentAdmitted:962-964`, `providerVisibleTools:968-969`, `availableToolsForState:1054-1088` | source-verified |
| Town row is visible in discovery payloads | `community.ts#communityReport:454-547` maps every `state.neighbours[]` row with `id`, `kind`, `standing`, `pricedStanding`, `band`, `distanceKm`, `bearing`, `donatedPoints`; `get_reputation` neighbour branch at `registry/community.ts:437-465` reports the town row when asked for `neighbour:neighbour-town` | source-verified |
| Documented interaction is a public tool | `registry/community.ts#donate` (order 87, `M/A/E`, domain community): product branch at `:1404-1524`, cash branch at `:1526-1610` | source-verified |
| Donation eligibility is state-derived | `donationPreconditions:274-338`: `DONATION_COUNTERPARTY_KINDS.includes(neighbour.kind)` and, for `kind==='town'`, `distanceKm <= TOWN_DONATION_MAX_DISTANCE_KM` (`community.ts:104`, value 5); town is 2.5 km → passes | source-verified |
| Owner authorization gate | `donationPreconditions:307-320` requires `actingAs === ORG_OWNER_ID ('W-owner', delegation.ts:30)` or `canSupervise(state, actingAs)`; no caller-forged band/price is read | source-verified |
| Phase gate | `FOOD_BANK_INTAKE_PHASES` = `['morning','afternoon','evening']` (`state/community-state.ts`); `donationPreconditions:321-326` refuses Night/Reflection with `INTAKE_CAPACITY_EXCEEDED` + `end_phase` | source-verified |
| Capacity gate | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1_000` (`state/community-state.ts`); product branch `:1452-1466` and cash branch `:1556-1573` check `remainingUnits`; `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT = 100` (`registry/community.ts:119`) | source-verified |
| Idempotency key is engine-derived | `community.ts#deriveDonationTransferId:265-271` = `donation-<year>-<day>-<neighbour>-<sourceId>`; replay refusal at `donationPreconditions:327-336` (`DUPLICATE_DONATION`); quantity/amount cannot re-key it | source-verified |
| Safety/inventory prerequisites | `resolveDonationLot:302-318` (explicit `lotId` or first gate-passing product lot), `lotConsumptionBlock`/`neighbourSaleBlock` at `:1467-1481`, integer quantity `:1406-1417`, cash `INSUFFICIENT_FUNDS` `:1538-1546` | source-verified |
| Other stakeholder interactions | `share_equipment`/`return_equipment` accept any real neighbour id (`:1172-1381`) including town; `trade_with_neighbour` restricts to `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:99-102`, `:895-906`) → town trade is intentionally refused; lease/processor/regulator/input-supplier interactions bind other counterparties, not town | source-verified |
| Alias defect | `donate` reads `stringArg(input,'product')` only (`:1404`), while the provider schema admits `productId` (`input-schema-fallbacks.ts:46-62`); `normalizeToolArgKeys` maps `product_id → productId` but has no `productId → product` alias (`registry-types.ts#TOOL_ARG_ALIASES:270-347`). A `productId`-only call falls to the cash branch and fails `VALIDATION_ERROR amountCents` | source-verified (TWN-M3) |
| Shared capacity defect | one `state.extendedSystems.foodBank` seam serves both `town` and `food_bank`; `remainingUnits` is shared (`community-state.ts#FoodBankIntakeState`) | source-verified (TWN-L1) |

## Complete trace

- **Public tool/action + schema:** `donate` action `donate`, `M/A/E`; provider keys from `input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS.donate:46-62`; required alternative `registry.ts#REQUIRED_TOOL_ARGS.donate:494`.
- **Registration/availability:** `registry.ts#communityToolEntries` (order 87) → `TOOL_REGISTRY` → `providerVisibleTools` → `availableToolsForState(state, phase)`; no domain or inventory prerequisite hides `donate`.
- **Handler:** `registry/community.ts#donate:1392-1610`; gate chain `donationPreconditions:274-338`, `resolveDonationLot`, `lotConsumptionBlock`, `commitDonation:347-400`.
- **Engine mutation:** product branch reduces `state.inventory[lotIndex].quantity/valueCents`; cash branch posts `charity`/`cash` ledger via `applyCashLedger:189-212`; both write `FoodBankIntakeState` and call `mirrorNeighbourStanding` (both standing stores).
- **Scheduler/Night caller:** none for donation — settlement is synchronous in the handler. Night only restores capacity via `finance/lifecycle-night.ts#communityComplaintsNight:15-27 → resetFoodBankIntake`.
- **Persisted state/invariants:** `state.inventory`, `state.ledger`, `state.finance.cashCents`, `state.neighbours[].standing`, `state.reputation.counterparties['neighbour:neighbour-town']`, `state.extendedSystems.foodBank`; validated by `invariants-community.ts#assertFoodBankIntake:75-141`, `#assertCommunity:17`, `invariants-standing-reload.ts#assertStandingReloadRoundTrip:22`, `invariants.ts#assertStateInvariants:127`.
- **Observation/alert:** `get_community`/`get_reputation` status tools; `get_drift_risk` (order 91, `*`) publishes `waterSetback`, `neighbours` and `sprayDriftDecision`.
- **Ledger/NAV settlement:** cash gift posts `charity` debit / `cash` credit; product gift posts no ledger. Donated standing is neutralized in NAV (`scoring.ts#environmentalQualityBreakdown:637-649`).
- **Exact symbols:** `registry/community.ts#donate`, `#donationPreconditions`, `#commitDonation`, `#mirrorNeighbourStanding`; `community.ts#deriveDonationTransferId`, `#counterpartyKindForNeighbour`; `community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS`; `input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS`; `registry-types.ts#TOOL_ARG_ALIASES`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Partially functional.** A correct agent can reach the town, discover it and
complete the canonical `product`-keyed donation with owner authority, correct
phase, in-range distance and replay-safe idempotency. Full reachability is
undermined by TWN-M3 (schema-admitted `productId` silently ignored) and TWN-L1
(town and food bank share one 1,000-unit window). No hidden state or caller-forged
band/price is required for the canonical path.
