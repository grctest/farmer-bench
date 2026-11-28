# Stage 2 — Acquisition — cow farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent buys `dairy_cow`/`beef_cow_calf`/`feedlot`, orders feed/additives/minerals/bedding, schedules forage, assigns pasture and respects housing capacity.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `buy_livestock`, `order_input`, `manage_forage schedule/test/budget/status`, `manage_pasture assign/status` | livestock/inputs/forage/housing groups | canonical species and aliases admitted | source-verified |
| Purchase defaults | `tools/livestock/registry-livestock-sales.ts#buyLivestock` | wave-1 remediation | purchase without age defaults to mature breeding age; new herd gets short feed/water reserve | source-verified |
| Pricing | `tools/registry/markets.ts`, `tools/registry/inputs.ts` | catalog/live-state quotes | caller price ignored; refuge bounds validated | source-verified |
| Housing | `engine/housing.ts#checkHousingCapacity`, `tools/registry/housing.ts` | cap enforced | confined/pasture caps distinct | source-verified |
| Ledger | `engine/ledger.ts#postLedgerEntry` | purchase/debit once | reconciled at commit | source-verified |

## Trace

- **Exposed / reachable:** all acquisition tools provider-visible; `realism_v1` cohort detail is opt-in via `--livestock-detail cohort|individual` (README:14).
- **Executed / effective:** purchase creates herd with reserves; forage work orders bind or queue with actionable activation.
- **Observable / recoverable:** delivery dates, inventory units and cash returned; caller-forged values ignored.
- **Settled / durable:** cash posts once; herd value enters NAV.
- **Repeatable:** repeat purchases respect cap and cash.

## What works
Wave-1 purchase defaults, catalog pricing, housing caps and work-order binding are live.

## What is broken or missing
No acquisition-stage finding.

## How to fix
None required.
