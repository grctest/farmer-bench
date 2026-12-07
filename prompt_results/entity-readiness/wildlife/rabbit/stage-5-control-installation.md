# Stage 5 - Control installation

`install_wildlife_control` charges the per-acre cost, refuses duplicates and the
four-control cap, checks cash before posting, and stores a bounded record read by the
damage math. The only rabbit-targeting control is a short-lived repellent, and the
required-argument schema is incomplete.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `install_wildlife_control` entry | `src/farmbench/tools/registry/wildlife.ts:111-158` | source-verified | One entry, `field_work`, phase `M/A/E` |
| Exposed | `WILDLIFE_CONTROLS` | `src/farmbench/engine/wildlife.ts:96-133` | source-verified | repellent targets deer/rabbit/goose |
| Reachable | no prerequisite/available predicate | `src/farmbench/tools/registry.ts:747-771` | source-verified | Available in M/A/E |
| Executed | `installWildlifeControl` | `wildlife.ts:642-746` | source-verified | Lookup, duplicate, cap, cash, ledger |
| Executed | duplicate + cap | `:656-664` | source-verified | Active-only filter; specific codes |
| Executed | cost + cash | `:665-671` | source-verified | `max(1,round(acres*costPerAcre))`; refusal before ledger |
| Settled | ledger post | `:696-708`, `:724-727` | source-verified | Balanced crop_protection/cash |
| Effective | suppression | `:412-431` read at `:526` | source-verified | `min` over controls; best single efficacy |
| Effective | habituation/expiry | `controlEfficacy` `:274-293` | source-verified | `efficacy-elapsed*habituation`, 0 past persistence |
| Bounded | invariants | `engine/state/invariants-extra.ts:521-550` | source-verified | Caps and record validity |

## Trace

Registry handler (`tools/registry/wildlife.ts:127-157`) -> `installWildlifeControl`.
Payback uses fresh observation values, else exact hidden pressure when the seam exists
(`:672-676`). Cost is acres-scaled; the record id is unique across all fields
(`:687-695`).

Rabbit control arithmetic: `repellent` starts at 0.38 efficacy and loses 0.009/day, so by
day 30 it is 0.11 and it expires after day 30 (`:286-292`). The rabbit exposure window is
90 days and the seasonal peak is day 60, i.e. after the first repellent has expired.
Re-installation is possible only after expiry (active-only duplicate filter), at full
cost each time. Also, `targetObservedPressure` takes the max over all targets
(deer/rabbit/goose), so a deer sighting can justify a purchase attributed to rabbit
(`:298-308`).

## Gate verdict

Exposed/Reachable/Executed/Effective/Settled: **pass with defects**
(`WLD-RABBIT-04`, `WLD-RABBIT-02`, `WLD-RABBIT-08`).
