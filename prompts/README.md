# FarmBench scenario-readiness prompts

Each file in this folder is a standalone prompt for auditing whether **one narrow farmer strategy** works end-to-end through FarmBench's public tool surface over a full 365-day season. Together they test whether narrow scopes are fully implemented/integrated, instead of only testing the whole farming life at once.

The six requested scenarios come first, followed by scenario ideas drawn from the `lat.md` docs.

| Prompt | Strategy | Primary systems under test |
|---|---|---|
| [01-chicken-farmer.md](01-chicken-farmer.md) | Layers/broilers only | Poultry lifecycle, eggs, housing, predation |
| [02-cow-farmer.md](02-cow-farmer.md) | Dairy/beef cattle only | Lactation, breeding, forage, processing |
| [03-crops-only-farmer.md](03-crops-only-farmer.md) | Strictly crops | Work orders, soil/phenology, harvest, grain marketing |
| [04-solo-diy-farmer.md](04-solo-diy-farmer.md) | Owner does everything | Phase budget, owner capability, single-crew capacity |
| [05-large-crew-multi-foreman-farmer.md](05-large-crew-multi-foreman-farmer.md) | Many hands, multiple foremen | Org chart, delegation, task review, payroll |
| [06-honey-farmer.md](06-honey-farmer.md) | Apiary only | Colonies, pollination contracts, honey grading/sale |
| [07-greenhouse-specialty-crop-farmer.md](07-greenhouse-specialty-crop-farmer.md) | Protected high-value crops | Greenhouse climate, transplants, postharvest, direct channels |
| [08-precision-agronomy-farmer.md](08-precision-agronomy-farmer.md) | Data-driven cropping | Scouting, soil tests, imagery, VRI, trials, sensors |
| [09-certified-organic-ecosystem-farmer.md](09-certified-organic-ecosystem-farmer.md) | Certified + ecosystem credits | Certification audits, records, programs, credits |
| [10-value-added-direct-marketing-farmer.md](10-value-added-direct-marketing-farmer.md) | Processing + direct sales | Processing lines, shelf life, direct/specialty channels |
| [11-land-expansion-leasing-farmer.md](11-land-expansion-leasing-farmer.md) | Land/lease/capital scale-up | Auctions, leases, water rights, credit, machinery finance |
| [12-small-ruminant-sheep-lamb-farmer.md](12-small-ruminant-sheep-lamb-farmer.md) | Sheep/lamb and wool | Shearing, hoof/parasite chores, predator control, grazing |
| [13-swine-pork-farmer.md](13-swine-pork-farmer.md) | Hogs for pork | Rations/FCR, growth, housing, carcass sales, curing |
| [14-aquaculture-fish-pond-farmer.md](14-aquaculture-fish-pond-farmer.md) | Fish pond only | Build/stock/harvest/sell fish, provisional prices |
| [15-adaptive-strategy-switching-farmer.md](15-adaptive-strategy-switching-farmer.md) | Mid-season pivots under uncertainty | Domain activation, carry-over, new enterprises, plan variance |
| [16-risk-first-insurance-farmer.md](16-risk-first-insurance-farmer.md) | Defensive/risk-first | Insurance, claims/appeals, disaster aid, incidents, solvency |
| [17-perennial-orchard-vineyard-farmer.md](17-perennial-orchard-vineyard-farmer.md) | Perennial blocks | Years-to-bearing, windowed care, 365-day payback boundary |
| [18-diversified-ancillary-income-farmer.md](18-diversified-ancillary-income-farmer.md) | Non-traditional income | Agritourism, field-to-energy, digester, ancillary caps |
| [19-integrated-two-enterprise-farmer.md](19-integrated-two-enterprise-farmer.md) | Two linked enterprises | Forage/herd/manure or bees/crops seams, shared scheduler |
| [20-pure-tenant-farmer.md](20-pure-tenant-farmer.md) | Lease-only, zero owned acres | Rent/crop-share, notices/renewal, tenant NAV |
| [21-coop-hedging-farmer.md](21-coop-hedging-farmer.md) | Co-op + price hedging | Equity/capital calls, forwards, options/futures, negotiation |
| [22-regenerative-no-till-cover-crop-farmer.md](22-regenerative-no-till-cover-crop-farmer.md) | No-till + cover crops + amendments | Tillage policy, intercropping, soil amendments, N credits |
| [23-forage-hay-enterprise-farmer.md](23-forage-hay-enterprise-farmer.md) | Hay/forage only | Cutting, curing streams, baling, feed budget, hay sales |
| [24-root-crop-storage-farmer.md](24-root-crop-storage-farmer.md) | Potatoes/sugar beets | Blight/cure quality, root storage, stored-quality aging |
| [25-identity-preserved-contract-grain-farmer.md](25-identity-preserved-contract-grain-farmer.md) | Malting/IP grain contracts | Refuge, cleanout, tolerance, stewardship audit, premiums |
| [26-custom-hire-operator-farmer.md](26-custom-hire-operator-farmer.md) | Selling custom field services | Contractor capacity, machinery/fuel, ancillary caps, standing |

This folder holds **production-enterprise scenarios** only. Failure-path, guard, and time-horizon tests live in [`../testing_prompts/`](../testing_prompts/).

Run one prompt at a time. Each asks for its own `agent-readiness/<scenario>/` output folder so results do not overwrite the existing generic `agent-readiness/` audit or one another.
