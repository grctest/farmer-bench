# Stage 2 - Right acquisition and cost

**Stage question:** Is the price handler-derived, does the purchase post cash and expiry once, can a caller forge a larger limit or longer term, and is a re-purchase a safe renewal?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (re-purchase resets usage - WRA-02) | source-verified |
| Observable & recoverable | Partial (no replacement disclosure) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Cost = annual_limit_ml×2,500×years + max_flow_lpm×100×years + field.acres×1,000 | `src/farmbench/tools/registry/water.ts#buy_water_right` (366-370) | source-verified | confirmed |
| Caller `acres` is validated then ignored; the right covers the field | `#buy_water_right` (337-344, 359-365); `water-rights.ts#acquireWaterRight` (248) | source-verified | confirmed |
| Years are capped at 10; caller cannot set limit or expiry | `#buy_water_right` (345-358) | source-verified | confirmed |
| Purchase replaces any existing right/well with the same id and resets `usedMl` to 0 | `#acquireWaterRight` (264-272); `#buy_water_right` (441-453) | source-verified | **WRA-02** |
| No refusal when the field already holds an active right; the response omits the replaced right's prior usage | `#buy_water_right` (322-512) | source-verified | **WRA-02** |
| Ledger posts land debit and cash credit once | `#buy_water_right` (455-476) | source-verified | confirmed |
| A zero-capacity source under drought is refused with the reason | `#buy_water_right` (392-422) | source-verified | confirmed |
| A free implicit right/well is created on feature parcels | `water-rights.ts#ensureFieldWater` (180-216), `#defaultWell` (157-166) | source-verified | **WRA-04** |

## Trace

`buy_water_right{fieldId, sourceId, years}` → source → cost → cash → drought availability → `acquireWaterRight` replaces the same-id records (usage reset, capacity replaced) → ledger → response without `expiresYearIndex`.

## Gaps

- **WRA-02:** the annual limit is replenishable by paying again, and a source switch replaces capacity silently.
- **WRA-04:** the implicit well bypasses the purchase.
