# Stage 4 - Biogas

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - source-only, runtime **not re-probed**.

## Scope

Reach the herd-size gate, build a digester, settle its annual contract revenue exactly once,
and return digestate nutrients to a field through the soil path. Establish whether any biogas
settlement has a live Night caller.

## Tool surface

| Tool | Domain / phase | Registration | Availability | Handler -> engine |
| --- | --- | --- | --- | --- |
| `build_digester` | markets / `M/A/E` | `diversification.ts#diversificationToolEntries` order 133 | none | `buildDigester` |
| `settle_biogas_revenue` | markets / `M/A/E` | order 134 | none | `settleBiogasRevenue` |
| `apply_digestate` | markets / `M/A/E` | order 135 | none | `applyDigestate` -> `soil.ts#applyNutrients` |
| `retire_enterprise` | markets / `M/A/E` | order 137 | none | `retireDiversifiedEnterprise` (stage 6) |

## Trace

### `build_digester`

- **Exact schema:** generated; handler reads no argument.
- **Registration / availability:** one entry, `markets`, `M/A/E`, no predicate.
- **Handler:** `diversification.ts` -> `buildDigester`.
- **Engine mutation:** sums all herd head; below `DIGESTER_MIN_HEAD` (100) returns
  `SCALE_NOT_MET` with `requiredHead`, `currentHead`, `navDeltaCents` and
  `enablingTool: 'buy_livestock'`. Requires `powerAvailable(state)`
  (`PRECONDITION_FAILED` naming `buy_automation`/`refuel_generator`), refuses a second digester
  (`ALREADY_BUILT`), checks cash (2,000,000c, `INSUFFICIENT_FUNDS`), posts `equipment`/`cash`
  capital and `losses`/`accounts_payable` decommission (10%), and appends a structure and one
  `DigesterState`.
- **Opening reachability:** the opening herd has 60 head (`scenario.ts`), so the agent must buy
  at least 40 more; layer purchase is 350c/head, so the gate is reachable for 14,000 cents.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** `extendedSystems.diversified.digesters` (validated ids,
  dates, non-negative capital/revenue/liability by `assertDiversifiedState`; collection cap 20
  though only one can be built) and a `structures[]` row.
- **Observation / alert:** `get_enterprise_status.digesterStatus` publishes `herdHead`,
  `requiredHead`, `headShortfall`, `gateMet`, `flatRevenue`, `condition`,
  `settlementDueDay: 365`, `lastSettledYearIndex`, digestate lots and `enablingTool`.
  The enabling tool is `buy_livestock` whenever no digester exists - even when the herd gate is
  already met and `build_digester` is the real next step (F18-20).
- **Ledger / NAV settlement:** structure resale 60% of capital enters `structures`; decommission
  enters `obligations`; cash falls by capital.
- **Evidence class:** source-verified.

### `settle_biogas_revenue`

- **Exact schema:** generated; handler reads no argument.
- **Registration / availability:** one entry, `M/A/E`, no predicate.
- **Handler:** `diversification.ts` -> `settleBiogasRevenue`; the tool then rewrites
  `revenueCents` to `DIGESTER_ANNUAL_REVENUE_CENTS` and publishes `flatCashCents`,
  `digestateCoproductCents` and `coproductInventoryCents` (F18-23).
- **Engine mutation:** requires a digester (`PRECONDITION_FAILED`, names `build_digester`);
  refuses `ALREADY_SETTLED` on `lastSettledYearIndex` or the `biogas-settlement:` once key;
  posts `cash`/`other_income` for the flat 1,000,000c contract; books digestate inventory
  (`inventory` debit / `other_income` credit, value 2c/kg) and charges its production value plus
  1c/kg handling to cash (`fertilizer` debit / `cash` credit); appends one `digestate` inventory
  lot `DIGESTATE-<digester>-<year>`; stamps `lastSettledYearIndex`.
- **No day gate:** unlike energy settlement, it pays on any day, including day 1, while status
  says `settlementDueDay: 365` (F18-14).
- **Scheduler / Night caller:** **none** - manual tool only. No Night pass settles biogas.
- **Persisted state / invariants:** digester stamp and the digestate inventory lot. There is no
  once guard on the digestate lot id beyond the settlement once key.
- **Observation / alert:** `digesterStatus` and the `energyExport` slice (when the digester NAV
  delta is positive - it is exactly 0, so that branch is effectively meter-only).
- **Ledger / NAV settlement:** 1,000,000c income once per year; the digestate leg is NAV-neutral
  (cash down, inventory up by the same value) plus a 1,000c handling cost; applying it later
  moves inventory value to fertilizer expense and adds soil N.
- **Evidence class:** source-verified + committed-artifact (`tests/energy-settlement.test.ts`
  pins the production-cost postings and the gross `flatCashCents` label).

### `apply_digestate`

- **Exact schema:** generated; `fieldId`/`field_id` is kept because the description names a
  field.
- **Registration / availability:** one entry, `M/A/E`, no predicate.
- **Handler:** `diversification.ts` -> `applyDigestate`.
- **Engine mutation:** refuses without an installed digester (`PRECONDITION_FAILED`, names
  `build_digester`), unknown field, energy field (`FIELD_IS_ENERGY_SITE`), a second application
  on the same field/day (`ALREADY_APPLIED`), or no positive digestate lot (`NO_DIGESTATE_INPUT`,
  mapped by the tool to registered `INVENTORY_SHORT` with `engineCode`). It consumes at most
  `max(1, round(acres))` kg, posts `fertilizer`/`inventory` for the consumed value, applies
  `nitrogenKgHa = max(1, round(kg*0.075))` through `soil.ts#applyNutrients`, adds residue, and
  stamps the field's last application.
- **Stranding:** after the digester is retired, digestate lots remain but this tool refuses;
  `byproductSaleGate` refuses to sell digestate at every sale path. The lot is unreachable
  (F18-15).
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** field `lastDigestateDay/YearIndex`; inventory.
- **Observation / alert:** digestate lots published by `get_enterprise_status`.
- **Ledger / NAV settlement:** inventory value down, fertilizer expense up, soil N up (priced
  through the soil-quality NAV bucket).
- **Evidence class:** source-verified.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
| --- | --- | --- | --- | --- |
| 1 | Three actions registered once, correct domain/phase, provider-visible | source-verified | orders 133-135 | pass |
| 2 | The 100-head gate is reachable from the 60-head opening | source-verified | `DIGESTER_MIN_HEAD`; opening head 60; layer 350c/head | pass (buy 40) |
| 3 | A second digester is refused | source-verified | `ALREADY_BUILT` | pass |
| 4 | Structure and decommission enter NAV once | source-verified | `structures` + `accounts_payable` -> `obligations` | pass |
| 5 | Annual revenue settles once per year | source-verified | `lastSettledYearIndex` + `biogas-settlement:` once key | pass |
| 6 | Settlement timing agrees with the published due day | source-verified | no day check; status says 365 | **fail** (F18-14) |
| 7 | Reported revenue equals realized cash from the settlement | source-verified | tool overrides with gross; cash moves by revenue - value - handling | **fail** (F18-23, Low) |
| 8 | Digestate returns nutrients through the soil path | source-verified | `soil.ts#applyNutrients` | pass |
| 9 | Digestate remains usable after the digester is retired | source-verified | digester-presence gate in `applyDigestate` | **fail** (F18-15) |
| 10 | Any biogas settlement runs automatically at Night | source-verified | no caller of `settleBiogasRevenue` outside the tool | **no** - manual only, by design or omission |
| 11 | The status names the correct next tool | source-verified | `digester === undefined ? 'buy_livestock' : ...` | **fail** when head >= 100 (F18-20) |

## Stage verdict

**Partially functional.** Build, annual settlement and nutrient return are implemented and idempotent, with one real coproduct path. The published due day disagrees with the engine,
the digestate coproduct can be stranded by retirement, and the status hint is wrong exactly
when the herd gate has just been met. Economically a digester is approximately NAV-neutral in
one year (`digesterNavDeltaCents()` is 0, minus 3,000c of digestate costs) - it preserves
capital rather than earning a one-season profit.

## Notes / non-findings

- The flat biogas revenue is an explicit product decision (`BIOGAS_REVENUE_IS_FLAT`), not a
  hidden head-based tariff; feedstock still scales the digestate coproduct.
- `settle_biogas_revenue` charges the digestate's value to cash as a production cost, so the
  coproduct is not free income; the test pins this.
- `apply_digestate` adds only nitrogen; digestate P/K are not returned. Recorded as a modelling
  simplification, not ranked.
