# Domain Tool Definitions

This folder contains ordered tool-definition fragments grouped by agent-facing domain. The parent registry composes these fragments into the canonical tool set, whose schemas and phase availability are shared with dispatch and documentation.

| File                                               | Tool domain                                                                                                                                                |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [advanced-systems.ts](./advanced-systems.ts)       | Negotiation, options, ecosystem markets, supply shocks, competitors, genetics, zones, plus foundation placeholders.                                        |
| [animal-care.ts](./animal-care.ts)                 | Husbandry tasks, culling, euthanasia, rehoming, and care ledgers.                                                                                          |
| [apiary.ts](../livestock/apiary.ts)                | `manage_bees` dispatcher over pollination contracts and colony actions (place/split/feed/treat/requeen/harvest).                                           |
| [bees.ts](../livestock/bees.ts)                    | Read-only `get_bee_treatment_guard` check.                                                                                                                 |
| [certification.ts](./certification.ts)             | Certification applications, log records, status reads, and seeded audits.                                                                                  |
| [clock.ts](./clock.ts)                             | Phase advancement and reflection.                                                                                                                          |
| [community.ts](./community.ts)                     | Reputation reads, neighbour trade, donations, and complaints.                                                                                              |
| [compliance.ts](./compliance.ts)                   | Voluntary synthetic N-plan and annual-application records, provisional simulation-only MMP filings and fee collection, MMP status, and regulatory reports. |
| [documents.ts](./documents.ts)                     | Farm document creation, filing, and review.                                                                                                                |
| [events.ts](./events.ts)                           | Event inspection and event-related responses.                                                                                                              |
| [field-work.ts](./field-work.ts)                   | Planting, spraying, fertilising, lime, harvest, irrigation, termination, pest, tile, pivot, plus stocked fertilizer and paid soil-test submissions.        |
| [finance.ts](./finance.ts)                         | Finance, credit, cooperative equity, and lending.                                                                                                          |
| [foundation.ts](./foundation.ts)                   | Post-A–H seams and placeholder tools for unowned waves.                                                                                                    |
| [info-advice.ts](./info-advice.ts)                 | Free `get_advice` versus paid lagged/noisy advice channels.                                                                                                |
| [info-economy.ts](./info-economy.ts)               | Sensors, scouting, strip trials, marketing plans, forecasts, subscriptions, and event feeds.                                                               |
| [info-records.ts](./info-records.ts)               | Helper only (no tools): sensor/scouting/trial/plan/forecast state builders and pagination.                                                                 |
| [info-value.ts](./info-value.ts)                   | Sensor/strip-trial aliases plus `get_value_of_information`.                                                                                                |
| [land-auctions.ts](./land-auctions.ts)             | Land-auction listing, bidding, lease negotiation, and rent renegotiation.                                                                                  |
| [inputs.ts](./inputs.ts)                           | Input-product orders and inventory.                                                                                                                        |
| [insurance.ts](./insurance.ts)                     | Crop and asset insurance actions.                                                                                                                          |
| [labor.ts](./labor.ts)                             | Hiring, scheduling, and workforce management.                                                                                                              |
| [leases.ts](./leases.ts)                           | Land lease actions and agreements.                                                                                                                         |
| [livestock.ts](../livestock/livestock.ts)          | Herd inspection and livestock management.                                                                                                                  |
| [logistics.ts](./logistics.ts)                     | Transport and inventory movement.                                                                                                                          |
| [machinery.ts](./machinery.ts)                     | Machinery purchase, operation, repair, and fueling (aggregates auction/configure/logistics/repair fragments).                                              |
| [machinery-auction.ts](./machinery-auction.ts)     | Machine auction listing, settlement, and relisting.                                                                                                        |
| [machinery-configure.ts](./machinery-configure.ts) | `configure_machine` single-entry configuration.                                                                                                            |
| [machinery-logistics.ts](./machinery-logistics.ts) | Equipment calibration and refuelling.                                                                                                                      |
| [machinery-repair.ts](./machinery-repair.ts)       | Machine/structure repair and maintenance scheduling.                                                                                                       |
| [markets.ts](./markets.ts)                         | Market information, commodity sales, and contracts.                                                                                                        |
| [market-channels.ts](./market-channels.ts)         | Direct sales, contract-default appeals, and standing reads.                                                                                                |
| [markets-specialty.ts](./markets-specialty.ts)     | Specialty-contract settlement including malting-barley protein logic.                                                                                      |
| [memory.ts](./memory.ts)                           | Bounded agent-memory reads and updates.                                                                                                                    |
| [manure.ts](./manure.ts)                           | Provisional manure application, herd-stock consumption, retained field records, and a calendar-based winter restriction.                                   |
| [observe.ts](./observe.ts)                         | Farm observations, soil-test reports and IDW surfaces, fertilizer/manure application history, and provisional corn/soybean nitrogen guidance.              |
| [observability.ts](./observability.ts)             | Read-only paginated `get_field_status` / zone / grid / herd / NAV readers.                                                                                 |
| [operations.ts](./operations.ts)                   | General farm services and non-field operations.                                                                                                            |
| [programs.ts](./programs.ts)                       | Farm support program applications and management.                                                                                                          |
| [scheduler.ts](./scheduler.ts)                     | Work-order scheduling, inspection, and resumption.                                                                                                         |
| [storage.ts](./storage.ts)                         | Grain drying, storage, and inventory handling.                                                                                                             |
| [water.ts](./water.ts)                             | Water-right status, purchases, and well tests.                                                                                                             |

These fragments describe the agent interface, not the domain implementation: state transitions are delegated to engine modules. **Plan fit:** M6 and the tool framework in [Plan 17 §6.5](../../../../plans/17-implementation-spec.md); canonical registry requirements are in [Plan 24 §3.5](../../../../plans/24-canonical-spec.md).
