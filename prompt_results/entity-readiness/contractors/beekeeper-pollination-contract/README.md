# Beekeeper pollination contract entity audit (`neighbour-apiary`, `manage_bees`)

Fixed audit parameters (recorded, not executed): seed `contractors-beekeeper-pollination-contract`, ruleset `realism_v1` (zones and 1 m grid enabled), opening `buildStartingState(catalog)` on the default home-place farm (day 1, year 0, empty apiary, 10,000,000c cash), horizon 365 days / 4 phases / 1,460 ticks.

No runtime probe was performed: `bun test`, the check chain, a live model provider and a dispatcher probe were forbidden by the operator. Every claim is **source-verified** unless marked **committed-artifact**, **runtime-probed** (the single pure `exportToolSchemas()` read), **historical** (the earlier report/CHANGELOG), or explicitly not re-probed.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - the offer, accept, seam, pollination-factor and Night-settlement paths exist and are once-keyed, but the economic direction is inverted, the provider schema cannot express the accept call, settlement can fail a delivered contract, and calendar offers deliver nothing while suppressing honey.
- Economic: **Not established**. The calibrated fee is 7,750c/hive (band 6,500-9,000) with a seeded 0.9-1.1 bid factor, but the settlement is double-scaled by coverage and capped at 85% by a stale risk label, while the accepted direction pays the farm rather than charging it. Source arithmetic can show these distortions; it cannot establish entity profitability, and no fixed-seed 365-day run was executed.

## Finding counts

Critical 1 - High 6 - Medium 13 - Low 8 (28 total). See [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| Stage (prompt section 3) | Document | Result |
|---|---|---|
| 1 Identity, service ID and discovery | [01-identity-service-discovery.md](01-identity-service-discovery.md) | Partial |
| 2 What it actually does versus what it only records | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) | Partial |
| 3 Best time to engage | [03-best-time-bloom-window.md](03-best-time-bloom-window.md) | Partial |
| 4 Worst time to engage and window consequences | [04-worst-time-window-consequences.md](04-worst-time-window-consequences.md) | Partial |
| 5 Booking, lead time and capacity | [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) | Partial |
| 6 Pricing and reputation | [06-pricing-reputation.md](06-pricing-reputation.md) | Partial |
| 7 Service quality and gates | [07-service-quality-gates.md](07-service-quality-gates.md) | Partial |
| 8 Cancellation, penalties and failure modes | [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md) | Partial |
| 9 Interaction with fields, herds, machines and staff | [09-fields-herds-machines-staff.md](09-fields-herds-machines-staff.md) | Partial |
| 10 Settlement, ledger and NAV | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) | Partial |
| 11 Standing and reputation | [11-standing-reputation.md](11-standing-reputation.md) | Partial |
| 12 Profit and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Not verifiable at runtime; economic not established |
| 13 Invariants, guard paths and 365-day durability | [13-invariants-guard-paths-durability.md](13-invariants-guard-paths-durability.md) | Partial (365-day run not re-probed) |

## Headline findings

- **BEE-C1 (Critical):** acceptance books the pollination fee as farm income (`rent-out`, cash debit / `custom_work` credit) while the colonies pollinate the farm's own field; no rent-in producer exists, and the affordability check treats the inflow as a payment.
- **BEE-H1 (High):** settlement requires the stand to be flowering on `endDay`, which is the projected 70% GDD end of flowering, so a fully delivered contract can settle booking-only.
- **BEE-H2 (High):** the provider-facing `manage_bees` schema omits `hiveCount` (required by `accept_contract`) and `colonyId`.
- **BEE-H3 (High):** the neighbour apiary is never the service counterparty; capacity and reservations are the farm's own apiary.
- **BEE-H4 (High):** calendar/nectar offers bind no field, deliver no pollination, suppress honey all season, and pay only the 25% booking fee.
- **BEE-H5 (High):** the risk label is an offer-time projection; every acceptable field offer is fixed at 0.85 and a missing risk pays 1.0.
- **BEE-H6 (High):** a next-year contract cannot be cancelled in the year it was signed while it blocks the apiary.
- Preserved prior id: **BEE-A1** (Low) - offers are not an exported engine symbol.

Method and evidence classes: [verification.md](verification.md).
