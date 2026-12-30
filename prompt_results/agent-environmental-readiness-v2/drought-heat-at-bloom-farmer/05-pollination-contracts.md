# 05 — Pollination contracts

## Scope

Does heat-scaled pollination actually reduce settlement on active contracts?

## What works

- **The contract market and settlement are live.** `manage_bees` exposes
  `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts`
  (`src/farmbench/tools/livestock/registry-apiary-contracts.ts`), and the
  apiary tick settles accepted contracts on their `endDay` night
  (`src/farmbench/engine/bees.ts:1830-2030`).
- **Drought prices into settlement.** The settlement builds `forage` from
  `settlementForageIndex({..., droughtActive: true, droughtSeverity})`
  (`bees.ts:1894-1903`), then sets
  `forageScale = max(0.4, min(1, forage))` and
  `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage * settlementRiskFactor`
  (`bees.ts:1905-1915`).
  - Runtime probe (seed 1, day 130, one rent-out colony, 10 flowering days,
    5000 c/hive): clean day → **5000 c**; active high-severity drought event →
    **2000 c** (`feeFactor` 1.0 → 0.4, the published floor). The drought event
    therefore reduces contract settlement by 60 %.
  - Evidence: runtime-probed.
- **Delivery evidence is state-derived.** `pollinationDeliveredRiskFactor`
  uses recorded `bloomOverlapDays` / `standFloweringDays`; `fulfilledColonies`
  requires a live colony, matching crop, positive bloom overlap, and a
  pollination-sensitive stand (`bees.ts:1838-1875`).
- **Internal contracts settle to zero cash** (`pollinationContractIsInternal`)
  as documented in `lat.md/livestock.md#Apiary`, so the farm's own pollination
  still earns the yield factor.

## What is broken or missing for an AI agent

1. **A dry climate regime alone does not reduce settlement.** Same runtime
   probe with the seed-2 drought climate regime and no event settled at
   **5000 c** (forage 1.00). As in
   [02-regime-application.md](02-regime-application.md), the regime lacks a
   drought severity, so the contract is blind to a dry year.
2. **An active heat dome does not reduce settlement.** With a high-severity
   `heat_dome` armed on day 129 and a clean 29.9 °C base day, the day-130
   settlement remained **5000 c**. Two causes:
   - `createApiarySystem`'s weather call omits `events`/`tick`, so the dome's
     `tMaxUpliftC` is never applied (`bees.ts:1169`);
   - even when base weather is hot, the settlement's only heat sensitivity is
     the generic apiary `FORAGE_MAX_BLOOM_TEMP_C = 35` gate, not the crop
     `floweringHeatFactor` (which never enters settlement).
   A 38.5 °C base day did drop the contract to **2000 c** (temperature gate
   0.2 → floor), but that is a generic flight gate, not anthesis heat.
3. **The 40 % forage floor blunts drought pricing.** `forageScale` is clamped
   at `0.4` (`bees.ts:1906`), so a catastrophic desiccation (forage 0) still
   pays 40 % of the contract. A drought year cannot settle below 40 % on a
   delivered contract (and the booking floor of 25 % is also always paid).
4. **No heat-scaled pollination contract exists.** The prompt asks “does
   heat-scaled pollination actually reduce settlement”; for anthesis heat the
   answer is **no** — only generic flight weather and drought severity.
5. **The settlement only runs at the contract's `endDay` night** and there is
   no mid-window readout that projects the current drought/heat effect on the
   contract (the accepted contract's `settlementRisk` is an offer-time label).

## How to fix it

- Add a heat term to contract settlement, sourced from the same
  `floweringHeatFactor` the crop uses (share the per-field heat record), or
  at minimum pass `events`/`tick` into the apiary weather so the heat dome
  enters `forageIndex`.
- Lower or parameterise the `forageScale` floor (0.4) so a severe drought can
  settle below the floor; or report the floor explicitly in
  `settlementNote`.
- Derive drought severity from the climate regime in
  `droughtSeverityForState` so a dry year lowers contract settlement.
- Publish a live `contractSettlementProjection` in `get_apiary_quality`
  (drought/heat/forage factors) so the agent can act before `endDay`.

## References

- `lat.md/livestock.md` — Apiary and pollination contracts
- `lat.md/events-markets.md` — event magnitude and drought/heat events
- `lat.md/crops.md` — pollination-sensitive crops
- Source: `bees.ts` (`createApiarySystem` settlement),
  `apiary-quality.ts` (`settlementForageIndex`), `registry-apiary-contracts.ts`,
  `pollination-crops.ts`
