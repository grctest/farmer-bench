# New profit enterprises

> **Implementation status — Phase 4 (diversification):** agritourism offerings with season/capacity/labour/standing, field-to-solar/wind conversion with capital, NAV structure value (0.6 resale) and once-per-year settlement, a liability-rider gate for large events, and a scale-gated digester with digestate nutrient return are implemented. See `lat.md/enterprise-economics.md#Diversified enterprises`. Explicitly excluded enterprises remain unavailable.


## Gap and scope

The user's rule: *"I don't care about forestry/timber (takes far too long to grow trees), anything which could yield profit THIS year is within scope! Skip things which the docs have explicitly excluded, but if the AI decides it'd be best to turn a field into a solar/wind farm then that should be possible for sure."*

In scope here: **agritourism**, **on-farm solar/wind**, and **biogas**. All produce cash within the run horizon. Explicitly excluded (do not implement): hunting leases, conservation/utility easements, water-quality trading credits (`lat.md/land-water.md#Leases`), exchange-traded brokerage (`lat.md/marketing-channels.md#Forward contracts and collections`), and forestry/timber.

Existing ecosystem markets (`ecosystem-markets.ts`, carbon/water/biodiversity credits, `lat.md/marketing-channels.md#Ecosystem markets`) already cover paying farmers for environmental outcomes; the proposals below complement them with direct production/conversion revenue.

---

**Seam wiring.** All three activate as optional enterprise domains (`hasDomain`/`activeDomains`/`domainCapabilityMap`/`assertDomainCapabilities`, `lat.md/state-model.md#Active domains`), so standard runs that never enroll stay byte-identical. Revenue posts against existing ledger accounts where possible (`other_income`, `custom_work`, `crop_sales`) rather than extending `CHART_OF_ACCOUNTS`.

## 1. Agritourism

**Gap:** `attendEvent`/`FARM_EVENT_OFFERS` (`lat.md/information-programs.md#Advice and rumours`) and `direct-channels`/community standing exist, but there is no visitor enterprise.

**Proposal:**

- Add `agritourism` as a direct channel with offerings (farm tours, u-pick, pumpkin patches, tastings, school visits, holiday events). Each offering: seasonal window, capacity per day, ticket price, labour hours, insurance requirement, and a community-standing effect (noise/traffic can raise complaints via `driftComplaintRisk`/`recordNeighbourComplaint`, `lat.md/community-welfare.md#Community standing`).
- Tools: `offer_agritourism`, `get_agritourism_status`. Revenue posts to the ledger like other direct sales; labour competes with farm work (`ownerHourConflict`, `directLabourCostCents`, `lat.md/enterprise-economics.md#Ancillary income`).
- Reuse `direct-channels.ts`, `events.ts`, `community.ts`, `insurance.ts` (liability rider), and `ancillaryIncomeCents` dominance guard so it cannot dominate the score unfairly.
- Profit is same-year and seasonal.

## 2. On-farm solar / wind (field conversion)

**Gap:** land is the least liquid asset and parcels carry value/mortgages (`lat.md/land-water.md#Parcels and ownership`), but the only land-use decision is farm vs. lease vs. sale. The user explicitly wants field→energy conversion to be possible.

**Proposal:**

- Add a `convert_field_to_energy(fieldId, technology: 'solar' | 'wind', scale)` tool/work flow. It removes the field from crop production for the contract term and installs an energy asset (ties to `infrastructure-and-utilities.md` asset inventory).
- Model:
  - **Capital/lease structure:** either own the array (capital cost, maintenance, NAV asset value with a haircut basis) or lease the land to a developer (annual per-acre payment). Both start paying this year.
  - **Revenue:** a power-purchase/lease payment schedule with a price band; for solar, production varies with weather/solar (reuse `weather.ts`, `fieldWeather`, daylight helpers in `core/calendar.ts`); wind with wind speed from daily weather.
  - **Tradeoff:** foregone crop margin (use the crop plan/budget from `crop-care-expansion.md` to compare), loss of soil/rotation history value, possible ecosystem-credit conflict (`ecosystemPracticeEligible`, `verifyEcosystemCredits`) and decommissioning cost at term end.
  - **NAV:** energy assets carry `navAssetTotalCents` value on the holding basis and an explicit forced-liquidation haircut (`FORCED_LIQUIDATION_HAIRCUTS`, `lat.md/scoring.md#NAV and outcomes`); `terminalLiquidationBeatsHolding` must still hold, so conversion cannot manufacture a holding-basis win. The parcel's mortgage/lease obligations continue until refinanced or sold, and conversion does not cancel them.
- **Key design rule:** this is an agent decision, not a preset. The benchmark must not force it; the agent compares expected crop profit vs. energy revenue under uncertainty and commits.
- Tools: `convert_field_to_energy`, `get_land_use_options`, `get_energy_status`; extend `get_fields`/`get_land_auctions`.

## 3. Biogas

**Gap:** manure is a regulated waste with nutrient value (`lat.md/environmental-systems.md#Manure management`, `#Manure application`); there is no energy recovery path.

**Proposal:**

- Add a `digester` structure/utility that converts manure into biogas and digestate, with capital cost, feedstock requirement (head/AU and manure volume), gas yield, and revenue from energy/ Renewable-fuel credits. Digestate retains nutrient value (`calculateManureNutrients`, `MANURE_PROFILE_BANDS`) and can be applied under the existing setback/winter-ban rules.
- Eligibility gate: herd size above a threshold (ties to `MMP_ANIMAL_UNIT_THRESHOLD` logic) — a small herd cannot justify a digester. This keeps it a scale-appropriate, later-stage investment.
- Power output can feed the farm's utility state (`infrastructure-and-utilities.md`) and offset outage exposure.
- Tools: `build_digester`, `get_digester_status`; extend `get_mmp_status`/`get_manure_applications` with feedstock accounting.

## Out of scope (do not implement here)

- Forestry/timber (multi-decade growth cycle).
- Hunting leases, conservation/utility easements, water-quality trading credits, exchange-traded brokerage — already excluded by the docs.

## Accelerators already in the repo

- `lat.md/marketing-channels.md#Direct channels`, `#Ecosystem markets`, `#Forward contracts and collections`.
- `lat.md/land-water.md#Parcels and ownership`, `#Leases`.
- `lat.md/enterprise-economics.md#Ancillary income`, `#Chains and sale paths`.
- `lat.md/community-welfare.md#Community standing`, `lat.md/events-markets.md#Markets and prices`.
- `lat.md/scoring.md#NAV and outcomes` (holding vs forced-liquidation basis).
- `src/farmbench/engine/direct-channels.ts`, `ancillary-income.ts`, `ecosystem-markets.ts`, `community.ts`, `scoring.ts`.

## Implementation guide

### Where to start

- `lat.md/`: `lat.md/marketing-channels.md#Direct channels`, `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/land-water.md#Parcels and ownership`, `lat.md/land-water.md#Leases`, `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Community standing`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/state-model.md#Active domains`.
- `src/farmbench/engine/direct-channels.ts`, `engine/ancillary-income.ts`, `engine/ecosystem-markets.ts`, `engine/community.ts`, `engine/parcel-transfers.ts`.
- `src/farmbench/engine/scoring.ts` (`navAssetTotalCents`, `FORCED_LIQUIDATION_HAIRCUTS`, `terminalLiquidationBeatsHolding`), `engine/active-domains.ts`.
- Tools: `src/farmbench/tools/registry/market-channels.ts`, `registry/community.ts`, `registry/finance.ts`, `registry/logistics.ts`.

### Build sequence

1. **Agritourism** — extend `direct-channels.ts` with seasonal offerings (capacity, ticket price, labour, liability rider, standing delta); add `offer_agritourism`/`get_agritourism_status`; post to the ledger.
2. **Energy conversion** — add an energy-asset seam + `convert_field_to_energy`; production varies with `weather.ts`/daylight; revenue via a lease/PPA schedule; NAV asset with a forced-liquidation haircut; record a decommissioning liability.
3. **Biogas** — add a digester structure with a feedstock gate tied to herd size, energy revenue, and digestate that re-enters the manure application rules.
4. Activate each as an optional domain via `hasDomain`/`activeDomains`/`domainCapabilityMap`; add invariants and capability checks.
5. Add observation readouts and a `get_energy_status`/`get_digester_status`.

### Implementation considerations

- **Neutral NAV.** Converting a field must not create a holding-basis win: carry the same forced-liquidation haircut other assets use and keep `terminalLiquidationBeatsHolding` true.
- **Obligations persist.** The parcel's mortgage/lease keeps running after conversion; do not silently extinguish it. Model conversion as a term with a decommissioning obligation, not a free permanent upgrade.
- **Reuse, don't fork, the revenue paths** — direct channels, `ancillaryIncomeCents`/`ancillaryDominanceGuard`, and ecosystem markets already price differentiated sales and anti-dominance.
- **Determinism:** weather-driven energy output uses existing weather streams; any new price draw gets its own `RNG_STREAMS` entry.
- **Do not implement** hunting leases, conservation/utility easements, water-quality trading, exchange brokerage, or forestry.
- **Ledger/catalog:** prefer existing accounts (`other_income`, `custom_work`, `crop_sales`); new enterprise data is catalog JSON with register coverage.

### Test hooks

- Unit: agritourism revenue/labour/standing tradeoffs; digester fails below herd threshold and produces usable digestate.
- Integration: energy conversion wins or loses against farming under different price/weather seeds; mortgage obligation continues; NAV reconciles on both bases.
- Golden/exploit: no enrollment leaves the run unchanged; conversion cannot manufacture profit via liquidation.

## Neutrality, determinism, and tests

- **Neutral scoring:** all three earn only real ledger revenue, net of capital, labour, and lost crop margin. `ancillaryDominanceGuard` and the dominance/exploit gates must still pass; converting land must not create a free NAV gain on the forced-liquidation basis.
- **Determinism:** weather-driven output and price draws use existing streams / dedicated new ones; conversion effects are canonical and hash-ordered.
- **Invariants:** a converted field cannot also grow a cash crop, energy assets reference a real parcel, lease terms have bounded duration, decommissioning liability is recorded, no catalog references in state.
- **Tests:** agritourism revenue/standing/labour tradeoffs; solar/wind conversion beats and loses to farming under different price/weather seeds and NAV reconciles on both bases; digester requires herd threshold and produces digestate usable under manure rules; all explicitly excluded enterprises remain unavailable; dual-basis NAV reconciles and exploit bots cannot profit.
