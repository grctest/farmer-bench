# Stage 7 - Profit

Verdict: **Not verifiable**. Evidence class: **source-verified arithmetic**; persona economics not established.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Release, status and spray tools are registered. |
| Reachable | pass | Field releases work for targeted crops.
| Executed | pass | Engine paths traced. |
| Effective | pass | Suppression lowers pest pressure and improves quality.
| Observable / recoverable | pass | Status discloses targets and remaining days.
| Settled / durable | partial | Consumed lot value is not written down (BI-01).
| Repeatable / economical | **not established** | No fixed-seed timely/mistimed/repeated/omitted release lane exists.

## Reconciliation

- Release cost: `acres × costCentsPerAcre` cash debit; retained lot value (BI-01).
- Suppression: pressure × factor; yield and quality.
- Avoided spray costs: REI, drift, resistance, coverage, fuel (not booked against beneficials explicitly).
- Cash, inventory, NAV: `computeNav`.

## Result

- Technical support: **partial**.
- Economic viability: **not established**; only three pest ids are addressable, so most crops have no release decision to time.
