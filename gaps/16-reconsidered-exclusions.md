# 16 — Reconsidering explicitly excluded land domains

Several farming-adjacent domains are **explicitly declared out of scope** in the existing docs. This document does not demand they all be built; it flags which exclusions are worth revisiting because they are genuine farm-management decisions, distinct from the two areas the user placed out of scope (home life and post-death succession).

## Implementation status

**Implemented (v1, two domains).** `src/farmbench/engine/land-enterprises.ts` adds annual conservation easements (paid rent, field removed from crop development via `enterpriseUse`) and hunting leases (paid fee, safety notice), with early-exit clawback, bounds and alerts. Tools: `enroll_land_enterprise`, `terminate_land_enterprise`, `get_land_enterprise_status`. See `lat.md/land-water.md#Reconsidered land enterprises` and `tests/unit/engine/land-enterprises.test.ts`.

Still excluded by design: utility easements, water-quality trading (covered in principle by `ecosystem-markets.ts`), exchange-traded brokerage and multi-decade forestry.

## Exclusions found in the docs

- `lat.md/enterprise-economics.md#Diversified enterprises`: "Hunting leases, easements, water-quality trading, exchange brokerage and forestry remain out of scope."
- `lat.md/land-water.md#Leases`: "hunting leases, conservation/utility easements and water-quality trading credits are excluded" — only fixed, flex, 50/50 crop-share and per-acre/per-AUM pasture/grazing leases are allowed.
- `lat.md/marketing-channels.md#Forward contracts and collections`: "exchange-traded brokerage stays out of scope."
- `lat.md/compliance-trade.md#Employment compliance and PPE`: "Household and life-simulation mechanics remain out of scope" — this one correctly matches the user's scope rule and should stay excluded.

## Which are worth revisiting

### Conservation and water-quality trading (high value)

`lat.md/marketing-channels.md#Ecosystem markets` already models carbon, water and biodiversity credits with verification, permanence clawback and NAV value. Water-quality trading is nearly the same mechanism, and nutrient runoff is already priced in `lat.md/crops.md#Soil` (`phosphorusPotassiumRunoffKgHa`) and manure setbacks (`lat.md/environmental-systems.md#Manure application`). Reintroducing it as a credit/credit-purchase market would be low-cost and would test whether an agent can monetise environmental performance.

### Conservation / utility easements (medium value)

Easements are a land-use and income decision: enrolling acreage restricts operations but pays rent and may interact with CRP (`lat.md/finance-night.md#Transfers and compliance`) and ecosystem markets. The existing lease engine (`lat.md/land-water.md#Leases`) and parcel state (`lat.md/land-water.md#Parcels and ownership`) provide most of the scaffolding.

### Hunting leases (low-to-medium value)

A hunting lease is simply another lease type with season, safety/liability and neighbour effects. It fits the lease engine and community standing (`lat.md/community-welfare.md#Community standing`), and adds a modest ancillary-income option. It is a farm business decision, not home life.

### Forestry / agroforestry (medium, larger effort)

`lat.md/enterprise-economics.md#Diversified enterprises` already handles field-to-energy conversion with a structure seam, decommissioning liability and an `energyUse` land-use flag. A tree-crop/woodlot enterprise could reuse that pattern: long rotation, thinning/harvest cycles, and a distinct NAV line. It overlaps with gap 02 (orchard perennials), so implement together if at all.

### Exchange-traded brokerage (low value, high risk)

The docs deliberately keep brokerage out while modelling forwards and options (`lat.md/enterprise-economics.md#Options and negotiation`, `lat.md/marketing-channels.md#Forward contracts and collections`). Adding full exchange mechanics would mostly duplicate `options.ts` with little new agentic skill. **Recommendation: leave excluded.**

## Implementation pattern if any is adopted

1. **State (`lat.md/state-seams.md`, `lat.md/state-model.md#Core and extensions`)**: optional seam keyed to parcels/fields with a bounded enrolment/lease record; keep absent keys canonically omitted.
2. **Catalog (`lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`)**: add versioned profiles with source register and provisional tags (`lat.md/catalog-domains.md#Registers and realism data`).
3. **Tools (`lat.md/tool-catalog.md#Money and risk`, `lat.md/tool-catalog.md#Markets and logistics`)**: add to `leasesToolEntries`, `marketChannelsToolEntries` or `diversificationToolEntries` as appropriate.
4. **Invariants (`lat.md/invariants.md`)**: validate exclusivity/stacking (`programStackingConflict`, `lat.md/information-programs.md#Programs`) so a field cannot be double-enrolled.
5. **Scoring (`lat.md/scoring.md#NAV and outcomes`)**: add an asset or income line, with haircuts and clawbacks, and calibration bands (`lat.md/validity.md#Calibration and performance`).
6. **Docs (`lat.md/land-water.md#Leases`, `lat.md/enterprise-economics.md#Diversified enterprises`)**: update the scope sentence when an exclusion is lifted.

## Acceptance signals

- Each revisited domain adds a genuine land-use/income trade-off with a cost and a constraint, not a free bonus.
- Enrolments are mutually exclusive where the docs say they should be, and violations fail through the existing result-code vocabulary (`lat.md/error-model.md#Tool result codes`).
- Standard-rule runs with no such enrolments remain bit-identical.
