# Verification - pure tenant farmer

## Fixed setup

Seed `1`, ruleset `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. No run executed; runtime **not re-probed**.

## Verified in source

| Check | Result |
| --- | --- |
| Opening is lease-only (one leased parcel, no owned) | `src/farmbench/engine/scenario.ts:547-587` |
| Lease tools registered | `tools/registry/leases.ts:398,550,1331,1604,1912,1979,2046` |
| Lease creation materializes parcel + field | `leases.ts:520-535` |
| Installments split and days 1/215 | `lease-engine.ts:306-320,421-451`; `obligations-night.ts:64,353-461` |
| Mid-season creation posts no rent (T-01) | `leases.ts:398-540` (no ledger call); `LEASE_TERM_START_DAY = 1` |
| Termination stops rent but keeps field (T-02) | `leases.ts:2046-2130`; `lease-engine.ts:1640-1700` |
| Termination advisory unsettled (T-03) | `leases.ts:2080-2130`; grep shows no other symbol |
| Crop-share kind on the wall (F20-01 resolved) | `lease-shared.ts:17`; `lease-engine.ts:1119`; `obligations-night.ts:57-62` |
| Crop-share wall amount overstated (T-04) | `leases.ts:1741-1745,1874-1880`; `lease-engine.ts:1160-1300` |
| Notice day, renewal, missed-notice uplift, renegotiation | `lease-shared.ts:14`; `lease-engine.ts:361,687-724,1586-1710,1940-2020` |
| Leased land excluded from NAV; rent liability | `scoring.ts:1524-1534,1541-1565` |
| Acreage report and spot check | `tools/registry/finance.ts:1810-1985`; `engine/fsa.ts:100-140` |
| Rent auction path | `tools/registry/land-auctions.ts:306-470` |

## Not verified

- No dispatcher probe or 365-day run.
- No lease was created, renewed, terminated or farmed.
- Whether T-01/T-02 change a real season's outcome in practice (they are proven from code paths, not observed).
- Tenant profitability under a real seed.

## Environment limitations

- `lat` CLI not on `PATH`; design docs read directly.
- Batch rules forbid the test suite and check chain.

## Evidence summary

Strongest: the opening is already a tenant farm and leased land is excluded from NAV.
Weakest: rent timing and lease exit (T-01/T-02).
