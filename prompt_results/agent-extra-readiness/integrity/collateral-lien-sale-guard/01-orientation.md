# Stage 1: Orientation

**Agent goal:** discover, before touching anything, which assets are pledged, what lien state each carries, what the lender expects, and which tools move the state.

## Documented contract

- `lat.md/finance.md#Lender covenants and collateral` (lines 43-51) says seven covenant names cover working capital, debt-to-NAV, current ratio, capex, new debt, insurance and collateral sales without consent; `COVENANT_CHECK_DAY` is 306, a breach gets a seven-day cure window, and a pledged asset cannot be sold until a released lien is recorded.
- `lat.md/finance.md` line 51 says `lienSaleStatusForLot` is "the one lien-aware sale gate for a consumed lot" and that "the lot badge and the refusal cannot disagree".
- `lat.md/land-water.md#Leases` (line 15) says a land sale asks the lien guard and names `pay_off_lien` then `release_lien`.
- `lat.md/marketing-channels.md#Ecosystem markets` (lines 63-69) covers credit enrollment; it is a cash/NAV program, not an inventory sale, so the lien only matters where a pledged asset's value feeds NAV.

## What the agent can actually see

| Readout | Live chain | What it reports |
| --- | --- | --- |
| `get_lender_status` | `src/farmbench/tools/registry/finance.ts#financeToolEntries` (tool at line 1500) | borrowing base, live covenant results and inputs, package status, line limit/spread, rollover decision, standing band, pledged collateral with `valueCents`/`lienRelease`/`lienPayoff`/`pledged`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay` (lines 1647-1770). |
| `observation.lender` | `src/farmbench/engine/observe.ts#lenderObservation` (3954-4000), included at 4372 | pledged ids, payoff/release ids, pledged "lots" with warehouse receipt and lien flags, advance cents, enforcement flag. Only present when a pledge, breach or loan default exists (3964-3970). |
| `get_upcoming_obligations` | `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` (251-305) | `line_due` (275) and `covenant_check` (306) deadlines, but only when `termLoans.length > 0` (273-280). |
| `get_inventory` | `src/farmbench/tools/registry/observe.ts` (tool at 421-445) | raw inventory lots, paginated. No lien, pledge or sale-block field. |

## What works

- The status tools are state-derived, not caller-derived: `pledgedCollateral` is built from `programsState.applications` markers (finance.ts 1647-1656), breach results from `covenantInputsFromState(state, navCents)` (1528, 1536), and NAV from `computeNav` (1522-1527).
- The orientation surface names the enabling tools: `get_lender_status`, `pay_off_lien` are validated tool references in `lenderObservation` (observe.ts 3971-3972), and `get_upcoming_obligations` points covenant/line deadlines at `get_lender_status`.
- An agent can see pledge state, release state and payoff readiness without opening another tool, and `nextCovenantCheckDay` advertises 306.

## Gaps for the AI agent

- **No lot-level lien badge (L4).** `get_inventory` returns the raw lots; an agent holding a pledged lot must cross-reference `get_lender_status.pledgedCollateralIds` or `observation.lender.pledgedLots`. The documented claim that "the lot badge and the refusal cannot disagree" has no badge to disagree with.
- **Standing band can contradict live breach state (L5).** `get_lender_status.standingBand` is derived from recorded breach markers (`openCovenantBreaches`), while `covenantBreached` is a live evaluation. Before the day-275/306 passes the band can read STRONG while the live result is breached.
- **Rate step-up is invisible (L5).** `persistedSpreadPts` reports only the package spread; the breach step-up lives in `programsState.funds['lender_spread_step_up_pts']` and is never surfaced.
- **`pledgedLots` is not lots-only (L6).** The observation maps every pledged collateral id (machines, structures, parcels included) into a `pledgedLots` row with warehouse-receipt semantics (observe.ts 3985-3991).
- **Deadline gate is too narrow (L8).** The operating line and covenant check exist without term loans, but `get_upcoming_obligations` only advertises them when term loans exist (finance.ts 273-280).

## Verdict

Orientation is functional for pledge/lien state through `get_lender_status` and the observation slice, but it is not lot-level and it can report a standing band that disagrees with the live covenant result. Findings: L4, L5, L6, L8.
