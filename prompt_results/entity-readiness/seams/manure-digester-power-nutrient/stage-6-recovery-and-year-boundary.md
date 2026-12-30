# Stage 6 — Recovery and year boundary

## Scope

A failed stage leaves no stranded cash, lot or nutrient credit, and the whole chain
repeats once in a second year without double counting.

## Failure-safe paths (source-verified)

| Failure | Behaviour | State effect | Source |
|---|---|---|---|
| `build_digester` herd < 100 | `SCALE_NOT_MET`, `enablingTool: buy_livestock` | none | `diversified-enterprises.ts:1335-1346` |
| `build_digester` cash < 2,000,000 | `INSUFFICIENT_FUNDS` before ledger | none | `:1364-1373` |
| `build_digester` second live digester | `ALREADY_BUILT` | none | `:1360-1362` |
| `settle_biogas_revenue` herd < 100 | `SCALE_NOT_MET` before postings | none | `:1482-1490` |
| `settle_biogas_revenue` second same year | `ALREADY_SETTLED` | none | `:1506-1511` |
| `apply_digestate` no lot | `NO_DIGESTATE_INPUT` → `INVENTORY_SHORT` | none | `:1855-1865` |
| `apply_digestate` same field-day | `ALREADY_APPLIED` | none | `:1840-1852` |
| `retire_enterprise` insufficient cash | `INSUFFICIENT_FUNDS` before postings | none | `:1718-1730` |
| `retire_enterprise` pledged asset | `SALE_REQUIRES_LIEN_RELEASE` | none | `:1660-1674` |
| `sell_power_export` pledged site | `SALE_REQUIRES_LIEN_RELEASE` | none | `diversification.ts:143-149` |
| `settle_power_export` grid down | `PRECONDITION_FAILED` (`GRID_DOWN`) | meter intact | `power-system.ts:768-778` |

## Recovery and year boundary

- **Year rollover:** `advancePhase` rolls day 365 to `yearIndex + 1`; nothing clears the
  digester, its structure, or existing digestate lots. The next year's
  `settle_biogas_revenue` gets a new once key (`...:<newYear>`) and a new lot id
  (`DIGESTATE-<digesterId>-<newYear>`), so the chain repeats once per year without
  re-crediting a prior year.
- **Second-year apply:** `lastDigestateDay/YearIndex` are stamped per year, so the same
  field can receive digestate again in year 2.
- **NAV:** the digester structure remains in `structures[]` (same 60% resale) and the
  decommission payable remains until retirement; year 2 adds another flat 1,000,000c
  revenue leg. `computeNav` reads persisted structures/inventory once per state.
- **Retire + rebuild (F1, High):** retirement removes the live digester and discharges
  the decommission payable, but the id allocator only scans live digesters. Rebuilding on
  a later day changes the lifecycle key and allows a second same-year settlement and a
  duplicate digestate lot id. This is the one recovery path that does not fail safely.
- **Missing cash check on settlement (F7, Low):** `settleBiogasRevenue` credits cash
  for the digestate value basis and handling cost without checking available cash, unlike
  `buildDigester`/`retire_enterprise`. A near-zero-cash farm can drive cash negative by
  up to `2 × digestateKg` (2,000c at 100 head) in the same call.
- **Hardcoded lien hint (F6, Low):** `retireDiversifiedEnterprise` always returns
  `enablingTool: 'pay_off_lien'` even when a payoff has already been posted; the shared
  chirp path (`lienSaleGuard`) would have returned `release_lien`.
- **Settlement readout (F4, Low):** `settle_biogas_revenue` reports gross
  `revenueCents = 1,000,000` while cash actually changes by `1,000,000 - value - handling`;
  the tool overrides the engine's net figure.

## Repeatability of the chain

| Step | Year 1 | Year 2 | Evidence |
|---|---|---|---|
| Build | once | not rebuilt (asset persists) | source-verified |
| Settle | once per digester-year | new once key & new lot id | source-verified |
| Apply | consumes lot | consumes year-2 lot | source-verified |
| Power export | once per meter credit sequence | new meter sequence | source-verified |
| NAV | structure + lot persisted | persisted | source-verified |

## Stage evidence matrix

| Gate | Expected | Observed | Evidence |
|---|---|---|---|
| Failed stage leaves no state | yes except F1/F7 | mostly yes | source-verified |
| Retry/recovery | specific code + enabling tool | yes except retirement lien hint | source-verified |
| Second year repeats once | yes | yes for year key/lot id | source-verified |
| No double count | carry-over state not re-credited | yes, except retire+rebuild | source-verified |
| Crash/harness faults | fail-closed | codes are registered; `INVENTORY_SHORT` mapping present | source-verified |
| Terminal 365-day state | reachable | not runtime-probed | not verified at runtime |

## Stage outcome

**Partially functional** (`source-verified`): ordinary failure paths are non-destructive
and the second year repeats cleanly, but the retire+rebuild path double-settles (F1)
and settlement lacks a cash guard (F7). No runtime probe was performed.

