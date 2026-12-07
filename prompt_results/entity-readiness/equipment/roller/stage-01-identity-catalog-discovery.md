# Stage 01 — Identity, catalog and discovery

**Stage question:** Does `roller` resolve exactly once with class `roller` T1, 75 hp, 6.1 m, sole operation `roll`, 700000¢/367500¢/15750¢ and zero-day lead, exposed through provider-visible tools without a shadow registration?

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
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| One row, kind `roller`, T1, 75 hp, 6.1 m, `["roll"]`, lead 0 | `src/farmbench/catalog/data/equipment.json:554-578` | source-verified | true |
| Prices 700,000 / 367,500 / 15,750 | same row | source-verified | true |
| `roll` is a published equipment operation | `src/farmbench/catalog/equipment.ts:8-30` | source-verified | true |
| `roller` is a published kind | `src/farmbench/catalog/equipment.ts:39-57` | source-verified | true |
| Duplicate ids rejected at load | `src/farmbench/catalog/equipment.ts:198-204` | source-verified | true |
| Catalog row projected through `get_machinery_status` | `src/farmbench/tools/registry/machinery.ts:681-690` | source-verified | true |

## Trace

`get_machinery_status` (`machinery.ts:632`) -> `equipmentCatalog` projection includes `equipmentId`, `kind`, `tier`, prices, `powerRequirementHp`, `workingWidthM`, `capabilities` -> agent discovers `roller` -> `buy_machine`/`lease_machine`.

## Specifics and gaps

- No second catalog entry or shadow registration for `roller` was found.
- T1 is not silently upgraded; `required_power_hp` is 75.
- The three price figures are consumed by acquisition/lease/disposal, not inert text (stage 02/11).
