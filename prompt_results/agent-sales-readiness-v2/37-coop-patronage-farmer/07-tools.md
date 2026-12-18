# Stage 7 - Tools: are the co-op actions exposed to the dispatcher?

**Question:** do the `src/farmbench/tools/registry/finance.ts` finance tools expose the co-op actions
to the dispatcher?

**Stage verdict: PASS WITH FINDINGS.** All nine co-op tools are registered once and are admitted in
M/A/E (two reads also at Night). No co-op tool is a placeholder or has an `available`/`prerequisite`
gate. The gaps are schema/description mismatches and one missing dry-run path, not reachability.

## Tool inventory (source-verified)

| Tool | Domain | Phase | Registered at | Backing action |
|---|---|---|---|---|
| `get_coop_status` | observe | `*` | `tools/registry/observe.ts:1539` | equity/haircut/shares/patronage read |
| `get_coop_equity` | finance | `*` | `tools/registry/finance.ts:2083` | equity/haircut/departure read |
| `join_coop` | finance | M/A/E | `finance.ts:2128` | buys shares, posts `coop_equity`/`cash` |
| `coop_capital_call` | finance | M/A/E | `finance.ts:2220` | pays an outstanding call |
| `schedule_coop_capital_call` | finance | M/A/E | `finance.ts:2384` | schedules the engine-derived call |
| `record_coop_failure` | finance | M/A/E | `finance.ts:2494` | files the failure marker |
| `leave_coop` | finance | M/A/E | `finance.ts:2531` | forfeits equity, starts cooldown |
| `pay_coop_call` | finance | M/A/E | `finance.ts:2602` | pays a defaulted call's write-down |
| `deliver_to_coop` | community | M/A/E | `tools/registry/community.ts:511` | grain sale + patronage split |

Assembly: `src/farmbench/tools/registry.ts:168` spreads `financeToolEntries`,
`:202` spreads `communityToolEntries`; `TOOL_BY_NAME` throws on a duplicate name, so the single
registration is structural.

## Probe evidence (runtime-probed, `--seed 1`)

`availableToolsForState(state, phase)` on a fresh run:

```
morning/afternoon/evening: get_coop_equity, join_coop, coop_capital_call,
  schedule_coop_capital_call, record_coop_failure, leave_coop, pay_coop_call,
  get_coop_status, deliver_to_coop
night: get_coop_equity, get_coop_status
```

## Findings

### T1 [Medium] The co-op channel readout names `sell_spot`, but only `deliver_to_coop` pays the co-op premium and patronage
`get_market_channels` (`tools/registry/quotes.ts:280-364`) lists `coop_contract` with
`enablingTool: 'sell_spot'` (`:355-356`, the ternary only distinguishes `direct`). `sell_spot`
settles the ordinary spot quote for its destination (`markets-tool-sell-spot.ts:458-463`) and never
applies the channel premium or patronage, while `deliver_to_coop` does both. The ranked haul board
also shows the co-op's 2% premium (`logistics.ts:498-506`), so an agent that follows the readout
sees a premium that settlement will not pay.
**Fix:** set the enabling tool per channel type (`coop` -> `deliver_to_coop`), and either include
the co-op premium in `sell_spot` settlement when the destination is the co-op or exclude the co-op
from the spot ranking so the two paths cannot be confused.

### T2 [Low] `deliver_to_coop` has no dry-run preview
`DRY_RUN_DOMAINS` (`tools/input-schema-fallbacks.ts:328-340`) contains `finance` but not
`community`, so the finance co-op tools can be previewed while the only grain-delivery tool cannot.
The settlement (price, premium eligibility, patronage split, booking consumption) is only visible
in the result after the sale.
**Fix:** add `community` to `DRY_RUN_DOMAINS` (the `withDryRun` wrapper already clones state) or
register a read-only `quote_coop_delivery` that returns `spotQuoteForLot(..., coop_contract)`, the
premium eligibility and the projected split without mutating.

### T3 [Low] `record_coop_failure` silently ignores its advertised `yearIndex`
The generated schema advertises `yearIndex`/`year_index` for this tool
(`tools/input-schema-fallbacks.json`, `record_coop_failure`), but the handler takes no arguments
(`finance.ts:2500`) and echoes nothing. Probed: `record_coop_failure {yearIndex: 7}` returned
`OK {key:"coop_failure:0", yearIndex:0}` - the caller value vanished. That violates the ignored-arg
policy (`lat.md/tool-domains.md#Ignored argument policy`) because `handlerArgSurfaceFor` derives the
"honoured" surface from the same table, so the dispatcher does not catch it.
**Fix:** read the argument (and validate it equals the current year) or drop it from the schema;
never leave a declared key unread and un-echoed.

### T4 [Low] Doc says `communityToolEntries` registers the co-op surface
`lat.md/community-welfare.md#Cooperatives` says "The cooperative tool surface is registered by
`communityToolEntries`". In fact seven of nine tools are in `finance.ts`, one in `observe.ts`, and
only `deliver_to_coop` is in `community.ts`.
**Fix:** correct the doc and split/own the registrations deliberately.

### T5 [Low] Two overlapping co-op read tools
`get_coop_status` and `get_coop_equity` both return equity, haircut value, haircut %, shares and
cooldown (the first adds cash patronage and call fields). Neither exposes the outstanding call or
patronage due.
**Fix:** keep one membership read with the full field set (see [01-orientation.md](01-orientation.md)).

## Verified working

- **runtime-probed** 9/9 tools are admitted by the dispatcher in their phases.
- **source-verified** No co-op tool carries an `available` or `prerequisite` gate, and none is in
  `PLACEHOLDER_TOOL_NAMES`.
- **runtime-probed** `deliver_to_coop` refuses caller price/premium keys at the schema boundary
  (`VALIDATION_ERROR: must NOT have additional properties`), and the handler also collects
  `standing/premium/price/priceCentsPerBu` into `ignoredArgs` (`community.ts:561-566`) if they ever
  reach it.
