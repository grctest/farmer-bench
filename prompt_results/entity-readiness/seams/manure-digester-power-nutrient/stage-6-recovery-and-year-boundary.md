# Stage 6: Recovery and year boundary

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Build, settle, apply, retire tools | `diversification.ts:325-419`; `retireDiversifiedEnterprise` `:1350` |
| Reachable | Retirement needs cash plus proceeds to cover the payable | `diversified-enterprises.ts:1379-1392` |
| Executed | Retirement discharges the payable once and removes the site/structure | `:1394-1490` |
| Effective | Refusals leave state unchanged | `:1381-1392` |
| Observable | Retirement data reports proceeds, released liability, cash paid, unpaid | `:1482-1489` |
| Settled | Decommission discharge once key | `:456-461` |
| Repeatable | **Rebuild after retire can reuse ids and settle again** | `:485-497`, `:1472-1477` |

## Trace and notes

- **F-02 (High, shared):** the year-boundary once key is derived from a lifecycle string that changes on rebuild, and ids are reused when the collection is empty, so a second settlement in the same year and a duplicate digestate lot are reachable.
- **F-08 (Medium):** `settleBiogasRevenue` posts digestate value and handling cost to cash without an affordability check (`:1261-1289`); a cash-poor farm is pushed negative without the `INSUFFICIENT_FUNDS` guard the build path has.
- **F-09 (Low):** `digesterNavDeltaCents` (`:1032-1039`) adds a full year of revenue and subtracts capital, resale and decommission once, ignoring digestate handling and the once-per-year settlement limit; the advertised delta is horizon-ambiguous.

Findings: F-02, F-08, F-09.
