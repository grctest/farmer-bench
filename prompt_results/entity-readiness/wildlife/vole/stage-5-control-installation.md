# Stage 5 - Control installation

`install_wildlife_control` charges the published per-acre cost, refuses duplicates and
the four-control cap, checks cash before posting, and stores a bounded control record
whose efficacy decays with habituation and expires. The stored control is read by the
same damage math. The main gaps are the required-argument schema and a hidden-truth
payback fallback.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `install_wildlife_control` entry | `src/farmbench/tools/registry/wildlife.ts:111-158` | source-verified | One entry, `field_work`, phase `M/A/E` |
| Exposed | `WILDLIFE_CONTROLS` | `src/farmbench/engine/wildlife.ts:96-133` | source-verified | Published cost/efficacy/persistence/habituation |
| Reachable | no prerequisite/available predicate | `src/farmbench/tools/registry.ts:919-943`; `tools/registry/wildlife.ts:111-158` | source-verified | Available in M/A/E without a hidden gate |
| Executed | `installWildlifeControl` | `src/farmbench/engine/wildlife.ts:642-746` | source-verified | Field/product lookup, duplicate, cap, cash, ledger |
| Executed | duplicate + cap | `:656-664` | source-verified | Active-only filter (`controlEfficacy>0`); `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED` |
| Executed | cost + cash | `:665-671` | source-verified | `max(1,round(acres*costPerAcre))`; `INSUFFICIENT_FUNDS` before ledger |
| Settled | ledger post | `:696-708`, `:724-727` | source-verified | crop_protection debit / cash credit, balanced; cash recomputed from ledger |
| Effective | suppression | `:412-431` read at `:526` | source-verified | `remaining = min(remaining, 1-efficacy)`; never stacks below best single efficacy |
| Effective | habituation/expiry | `controlEfficacy` `:274-293` | source-verified | `efficacy - elapsed*habituationPerDay`, 0 past persistence |
| Bounded | invariants | `src/farmbench/engine/state/invariants-extra.ts:521-550` | source-verified | Caps and record validity enforced |

## Trace

Tool -> `installWildlifeControl(state, fieldId, controlId, clock, {requireEconomicPayback, seed})`.
Payback decision uses `freshWildlifeObservation(...).values` if fresh, otherwise
`wildlifePressure(seed, clock, field)` when the seam exists (`:672-676`). Cost is
acres-scaled. Record id is `uniquePrefixedId('WC', taken)` across all fields (`:687-695`).

For vole, `rodent_control` starts at 0.62 efficacy and loses 0.002/day, expiring after
60 days; a second identical active control is refused, but a fresh one can be bought
after expiry because expired records are filtered out.

## Gate verdict

Exposed/Reachable/Executed/Effective/Settled: **pass with defects**.
`REQUIRED_TOOL_ARGS` does not declare `fieldId`/`controlId` for these tools
(`tools/registry.ts:446-560`; `WLD-VOLE-04`), and the payback fallback reads exact
hidden pressure (`WLD-VOLE-02`). NEW-01 adds a related schema/handler drift: admitted
`enforcePayback` aliases are unread.
