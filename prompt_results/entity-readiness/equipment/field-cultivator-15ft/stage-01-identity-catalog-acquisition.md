# Stage 01 — Identity, catalog and acquisition

**Stage question:** Does `field_cultivator_15ft` resolve exactly once as a tillage T1 `till` implement with 1,200,000¢/630,000¢/27,000¢, a 0-day lead, 150 hp and 4.6 m, arrive as a condition-60 starting unit with a 600,000¢ resale anchor, and can it be bought or leased once for accurate cash?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Guard gap (duplicate buy) | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| One row, tillage/T1/tractor, 150 hp, 4.6 m, `["till"]`, lead 0 | `src/farmbench/catalog/data/equipment.json:330-354` | source-verified | true |
| Prices 1,200,000 / 630,000 / 27,000 | same row | source-verified | true |
| Duplicate machine IDs rejected at load | `src/farmbench/catalog/equipment.ts:198-204` | source-verified | true |
| Starting unit condition 60, resale 600,000 | `equipment.json:1056-1061` | source-verified | true |
| Buy debits cash once | `src/farmbench/engine/equipment-acquisition.ts:63` | source-verified | true |
| Lease 12 months, 11 scheduled | `src/farmbench/tools/registry/machinery.ts:1653` | source-verified | true |
| Second buy of starting-fleet id allowed | `src/farmbench/tools/registry/machinery.ts:607-610` | source-verified | gap |

## Trace

`get_machinery_status` -> `buy_machine`/`lease_machine` -> `buyMachine` (`equipment-acquisition.ts:63`) or lease scheduling -> persisted `state.machinery.machines` -> `assertStateInvariants` -> NAV machinery bucket (`scoring.ts:574`).

## Specifics and gaps

- T1 needs no certification. Lead 0 means immediate availability.
- **Gap:** the starting-fleet bypass permits a second cultivator purchase (FC-01).
