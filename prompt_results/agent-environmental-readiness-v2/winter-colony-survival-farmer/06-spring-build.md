# Stage 6 — Spring build

## Scope

Do surviving colonies drive honey flow and pollination contracts in spring?

## Design intent

- `lat.md/livestock.md#Apiary` — colonies forage inside the calibrated bloom windows, produce honey, and rent out for pollination; `pollinationFactor` converts effective hives into crop benefit; split gates control spring expansion.
- `lat.md/community-welfare.md` — social/husbandry context; no direct spring mechanic beyond market standing.
- `lat.md/season-workflows.md` — spring is the nectar-season opening at day 60.

## Source trace (source-verified)

- `src/farmbench/engine/bees.ts#createApiarySystem` runs nectar flow only when `inNectarSeason` (day 60..240), the colony is `queenright`, and it is not rented for pollination. Flow scales with `rules.daily_nectar_flow_kg`, placement factor, bloom multiplier, siting hazard, water factor, and `(population / 10000) * (healthPct / 100) * forageWeather` in `updateColony`.
- `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor` and `FORAGE_DEARTH_FLOOR` suppress forage outside calibrated bloom windows.
- `src/farmbench/engine/agronomy.ts` applies `pollinationFactor(effectiveHives, requiredHives, …)` to crop yield when hives are placed/rented on a field.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts`:
  - `offers` builds field-bloom windows from `state.fields` or a calendar nectar-season fallback;
  - `accept_contract` binds a field (`fieldId` required when the offer itself carries none) and reserves colonies;
  - settlement at contract `endDay` pays only if the contract is not internal.
- `src/farmbench/engine/bees.ts#pollinationContractIsInternal` returns true whenever `contract.fieldId` is one of `state.fields`.
- `src/farmbench/engine/bees.ts#pollinationOfferFeeCentsPerHive` uses `calibratedPollinationFeeCentsPerHive()` with a seeded ±10% bid factor.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit` and `src/farmbench/engine/apiary-gates.ts#splitGate` govern spring splitting (queenright, population ≥ 10,000, health ≥ 50, syrup ≥ 5 kg, no withdrawal, enough season).

## Runtime probes (fixed seed `1`)

**Two-year spring recovery** (survivors of year 0, managed vs neglected):

```text
MANAGED  year1 day150: B-001 honey 4.4 kg, health 100, pop 20000
                       B-002 honey 2.9 kg, health 100, pop 11905
                       B-003 honey 4.4 kg, health 100, pop 20000
NEGLECTED year1 day150: (survivors have health 0, honey ~0)
```

Survivors of a managed winter resume nectar flow in the following spring; neglected survivors are health-0 zombies producing nothing.

**Split:**

```text
manage_bees action=split (with a colony-split lot) -> OK
parent B-001 pop 7500, daughter B-002 pop 7500, syrup split 5/5 kg,
daughterQueenStatus = "queenless", splitRecoveryUntilDay 126
```

**Pollination contract:**

```text
manage_bees action=offers -> POLL-0-60-240, feeCentsPerHive 7257,
  counterparty "Willow Creek Apiary"
accept without fieldId -> VALIDATION_ERROR "this offer names no field; pass fieldId"
accept with fieldId=F-001 -> OK, direction "internal", feePosted false,
  feeDepositCents 0
at day 241 night -> status "settled", settlementCents 6560, but direction
  "internal" so nightPayableCents = 0 and no ledger leg posts
```

## What works

- Spring nectar flow is live and driven by surviving population/health.
- Splits are gated, priced, and create a new colony with half the bees, honey and syrup.
- Crop pollination from on-farm hives is applied in the agronomy system.
- Contract offers, acceptance and settlement are state-mutating and invariant-clean.

## What is broken or missing

1. **Honey harvested in spring cannot be sold (High).**
   `harvestApiaryHoney` builds the inventory lot without an `origin`, `harvestReport` or `seedLotId`, while `sell_product` rejects untraceable `honey_extracted` lots via `lotConsumptionBlock`/`livestockProductGateBlock`:

   ```text
   sell_product honey_extracted -> TRACEABILITY_INCOMPLETE
   data: { productId: "honey_extracted", lotIds: ["HNY-0-180-evening-226"],
           enablingTool: "manage_livestock action:inspect" }
   ```

   `manage_livestock action=inspect` is read-only and does not stamp lot origin, and no other registered tool writes `origin`/`harvestReport` to a honey lot. The existing unit tests hide this by manually patching `origin` into lots in `tests/unit/engine/apiary-hive-management.test.ts#traceableHoneyLots`. `record_chain_audit` only writes a lifecycle-chain row; it does not stamp the inventory lot.
   *Fix:* in `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, add a lot origin, e.g. `origin: { herdId: harvestedEntries[0]?.colony.id ?? 'apiary', yearIndex: state.clock.yearIndex, day: state.clock.day }`, or extend `food-safety.ts#traceabilityComplete` with an apiary-colony source check.

2. **Pollination contract fees are unreachable for the farm (Medium).**
   `pollinationOffers` only enumerates `state.fields`, and `pollinationContractIsInternal` returns true for every offer's `fieldId`, so `internalService` is always true in `createApiarySystem`: deposit = 0, settlement payable = 0, no revenue account posted. `feeCentsPerHive` and the settlement math run but are multiplied out on the internal branch. The calibrated pollination band is therefore dead revenue code for a honey-focused farm.
   *Fix:* include at least one external counterparty offer (a neighbour-owned field id not in `state.fields`) labelled `direction: 'rent-out'`, or let the beekeeper counterparty supply its own field ids; then `settlementCents - deposit` posts to `pollinationRevenue`/custom work.

3. **Single-year scoring never sees spring recovery (Medium, structural).**
   Winter loss is applied at day 365 night; spring day 60 is before it. A default `--years 1` run only sees the terminal write-off, not the honey-flow or contract payoff of survivors. Multi-year runs (`--years 2+`) do.
   *Fix:* make the overwintering lens run at least two years or move the winter loss to an earlier boundary if the benchmark is intended to score spring recovery within 365 days.

4. **Split does not fund the daughter's queen (Low).**
   A daughter starts `queenless`; the agent needs a `requeening` lot or the daughter loses population at 7.5%/week. The split result does not include this requirement in `splitBlockers`/result.
   *Fix:* expose `requiresQueen: true` in the split result and/or include the daughter's `queenStatus` in the `splitBlockers` pre-check.

## Stage verdict

**Live in the engine, blocked at the revenue edge.** Survivors do drive spring honey flow, splits and on-farm pollination; the public sale path cannot monetise the honey, and pollination contracts never pay cash.

## Evidence

- `source-verified`: `bees.ts#createApiarySystem` nectar/flow/contract settlement, `#pollinationContractIsInternal`, `#pollinationOfferFeeCentsPerHive`; `apiary-gates.ts#splitGate`; `registry-apiary-contracts.ts#pollinationOffers`, `#manageApiaryContracts`; `registry-apiary-harvest.ts#harvestApiaryHoney`; `food-safety.ts#traceabilityComplete`; `registry-livestock-sales.ts#sellLivestockProduct`.
- `runtime-probed`: seed `1`; two-year spring probe, split probe, contract accept/settle probe, harvest/sell probe.
- `unit-test`: `tests/unit/engine/apiary-hive-management.test.ts` (harvest/sale uses a test-only `traceableHoneyLots` helper), `tests/unit/engine/bees-w7-environmental.test.ts` (flowering vs vegetative contract settlement).
