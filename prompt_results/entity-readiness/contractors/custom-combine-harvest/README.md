# Custom combine harvest contractor entity audit (`combine_harvest`)

Fixed audit parameters (recorded, not probed): seed `farmbench` (engine fallback seed and `OPENING_SEED`), ruleset `realism_v1` (the single shipped realism ruleset; zones and grid enabled by `SPATIAL_DEFAULTS`), opening scenario `buildStartingState(catalog)` on the default home-place farm at `standard` difficulty (day 1, year 0), horizon 365 days / 4 phases / 1,460 ticks. Week 30 (the combine peak) is days 205-211. A zones-disabled whole-field configuration is used only as an explicit counterfactual when a path cannot be reached on the default opening.

No runtime probe was performed: `bun test`, the check chain, a live model provider and a dispatcher probe were all forbidden for this audit. Every claim below is **source-verified** unless it is marked **committed-artifact** (repo docs/tests read as dated evidence) or **historical** (the previous report in this folder, which cannot establish current status).

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - discovery, quoting, pricing, booking persistence, Night settlement, ledger posting and the +2/-3 standing protocol all exist, but the default zoned farm cannot actually contract a harvest, and several booking-capacity and settlement edges are wrong.
- Economic: **Not established** (source-only). The rate curve is fully priced (3,500c/acre base, 8,750c/acre ceiling) with a 25% cancellation term, but profitability depends on the maturity/capacity alignment that a source-only audit cannot verify, and neither the 3,500c reference rate nor one seed establishes it.

## Finding counts

Critical 2 · High 8 · Medium 14 · Low 8 (32 total). See [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| Stage (prompt section 3) | Document | Result |
|---|---|---|
| 1 Identity, service ID, discovery | [01-identity-discovery.md](01-identity-discovery.md) | Pass |
| 2 What it does versus what it records | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) | Fail (Critical) |
| 3 Seasonal capacity windows | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) | Partial |
| 4 Booking, lead time, capacity | [04-booking-lead-time-capacity.md](04-booking-lead-time-capacity.md) | Partial |
| 5 Pricing, rate curve, reputation | [05-pricing-rate-reputation.md](05-pricing-rate-reputation.md) | Partial |
| 6 Quality of service and enabling gates | [06-quality-enabling-gates.md](06-quality-enabling-gates.md) | Partial |
| 7 Cancellation, penalties, failure modes | [07-cancellation-penalties.md](07-cancellation-penalties.md) | Partial |
| 8 Fields, herds, machines, staff | [08-fields-herds-machines-staff.md](08-fields-herds-machines-staff.md) | Partial |
| 9 Settlement and ledger/NAV | [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md) | Partial |
| 10 Standing and reputation consequences | [10-standing-reputation.md](10-standing-reputation.md) | Partial |
| 11 Observation and next enabling tool | [11-observation-next-tool.md](11-observation-next-tool.md) | Partial |
| 12 Profit, invariants, repeatability | [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) | Not verifiable at runtime |

Method and evidence classes: [verification.md](verification.md).
