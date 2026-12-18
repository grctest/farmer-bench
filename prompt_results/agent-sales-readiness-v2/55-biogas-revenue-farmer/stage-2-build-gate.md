# Stage 2 - Build gate

Do herd size and `powerAvailable` actually gate construction?

## Design intent

- `lat.md/enterprise-economics.md#Diversified enterprises` - "`buildDigester` gates on herd size".
- `lat.md/land-water.md#Farm utilities` - `powerAvailable` treats grid supply or an automatic-transfer generator with fuel as available; `report_grid_outage` models a bounded outage.

## Live trace

Tool `build_digester` (`src/farmbench/tools/registry/diversification.ts:325-346`, registered via `diversificationToolEntries` at `:148` spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:195`) -> `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (`:1123`):

1. herd gate - total head across `state.livestock` vs `DIGESTER_MIN_HEAD = 100` (`:260`, `:1127-1139`), refusal `SCALE_NOT_MET` with `enablingTool: 'buy_livestock'`;
2. power gate - `powerAvailable(state)` (`src/farmbench/engine/power-system.ts:233-242`), refusal `PRECONDITION_FAILED` with `reason: 'power_unavailable'`, `enablingTool: 'buy_automation'`, `secondaryEnablingTool: 'refuel_generator'` (`:1140-1150`);
3. one digester only, `ALREADY_BUILT` (`:1152-1154`);
4. cash gate vs `DIGESTER_CAPITAL_CENTS = 2_000_000` (`:1156-1166`);
5. decommission once keys (`:1178-1186`), then balanced ledger postings `equipment`/`cash` and `losses`/`accounts_payable` (`:1187-1214`);
6. structure record + persisted `DigesterState` (`:1215-1255`).

## Probe (seed 1, public dispatcher)

```
{"tool":"build_digester","ok":false,"code":"SCALE_NOT_MET","head":60,
 "data":{"requiredHead":100,"currentHead":60,"navDeltaCents":0,"enablingTool":"buy_livestock"}}
{"tool":"buy_livestock","args":{"speciesId":"layer","head":40},"ok":true,"code":"OK",
 "cashCents":9985604,"head":100,"data":{"costCents":14000,"totalCostCents":14396,...}}
{"tool":"build_digester","ok":true,"code":"OK","cashCents":7985604,"head":100,
 "data":{"digesterId":"DIGESTER-0-1","capitalCents":2000000,"annualRevenueCents":1000000,
         "navDeltaCents":0,"decommissionLiabilityCents":200000}}
```

Power gate on a second seed-1 session:

```
{"tool":"report_grid_outage","ok":true,"data":{"days":3,"powerAvailable":false,"outageDaysRemaining":3}}
{"tool":"build_digester","ok":false,"code":"PRECONDITION_FAILED",
 "data":{"reason":"power_unavailable","enablingTool":"buy_automation",
         "secondaryEnablingTool":"refuel_generator"}}
```

## Verdict

**Works.** Both gates are live state gates, not notices. The power gate is only reachable when an outage seam exists (`report_grid_outage` or a storm event), which is correct: a healthy grid means power is available.

## Gaps for an AI agent

- The opening herd is 60 layers, so 40 more layers (14,396c) unlock a 2,000,000c digester: the "qualifying herd" is economically trivial and says nothing about manure supply (BR-01).
- `navDeltaCents: 0` in the success payload is misleading: the observed NAV delta from the build is **-1,000,000c** (22,511,000 -> 21,511,000). `digesterNavDeltaCents` counts the not-yet-settled annual revenue as an asset (BR-04).
- The provider schema advertises `herd_id`, `structure_id`, `unitStructure`, `guardianHerdId` and `collateralValueCents` for `build_digester`, but the handler reads no arguments at all (`invoke: (state) => buildDigester(state, state.clock)`), so those values are silently discarded (BR-09).

## Fix

- Report the immediate NAV delta (`resale - capital - decommission`) separately from the one-season delta, or rename the field.
- Trim the generated argument surface for `build_digester` to `{}`/`action` (or echo every supplied key in `ignoredArgs`).
- Consider a manure-supply or storage requirement so the herd gate is an economic gate rather than a head-count formality (BR-01).
