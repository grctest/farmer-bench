# Stage 8 - Profit, invariants and repeatability (`arc_plc`)

Year reconciliation, state invariants, persistence across the year boundary and
a second season. Evidence setup: seed 42, ruleset `standard`, opening scenario
"standard diversified farm", horizon 365 days; **no runtime probe**. All
arithmetic below is source-derived from constants and committed catalog data,
not executed.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Opening base acres / APH | corn 20 / 180, soybean 16 / 55, winter wheat 4 / 65 | `src/farmbench/engine/scenario.ts:788-791` | source-verified |
| Opening market prices | corn 460, soybean 1150, winter wheat 600 c/bu | `src/farmbench/catalog/data/crops/{corn,soybean,winter_wheat}.json` `base_price` | committed-artifact |
| Reference prices | 442 / 1071 / 635 | `calibrated-finance.ts:281-287` | source-verified |
| Sequestration | 5.7% of gross | `calibrated-finance.ts:312-321` | source-verified |
| Participation fee | none | no fee in `postFsaArcPlc` (`programs.ts:1488-1718`) | source-verified |
| Compliance cost of a missed acreage report | 2,500c/day, cap 75,000c | `compliance-system.ts:53-63` | source-verified |
| Programs-state invariant | applications: unique non-empty strings; funds: finite non-negative numbers | `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (`:1809-1851`), called `invariants.ts:147` | source-verified |
| Invariant on `state.programs.{baseAcres,aph}` | none | shape at `src/farmbench/engine/state/record-state.ts:28`; no check found | source-verified |
| Invariant at dispatch / Night | state re-validated after each mutation | `runner/dispatcher.ts:1531-1553`; `engine/facade.ts:328-343` | source-verified |
| Persistence | `programsState.applications` / `funds` are part of `FarmState` and survive the year boundary; `fsa_paid` is year-scoped | `programs.ts:1172`, `:1507`; `lat.md/information-programs.md:39` | source-verified |
| Election persistence | `arc_plc:<kind>:<crop>` is not year-scoped; one active election per crop | `registry/programs.ts:1289-1301` | source-verified |
| Document-closure persistence | `program_docs_closed:arc_plc` never cleared | `registry/programs.ts:1954-1966` | source-verified |

## Year reconciliation (source-derived)

Using opening prices, PLC (day-215 spot assumed at the opening price for illustration):

| Crop | base | APH | reference | spot | price loss | gross = base*APH*loss*0.85 | net (5.7%) |
|---|---|---|---|---|---|---|---|
| corn | 20 | 180 | 442 | 460 | 0 | 0 | 0 |
| soybean | 16 | 55 | 1071 | 1150 | 0 | 0 | 0 |
| winter wheat | 4 | 65 | 635 | 600 | 35 | 7,735 | 7,294 |

ARC with a benchmark equal to `olympicYield * reference` pays zero at those
prices (actual revenue `spot * APH` exceeds the 86% guarantee for all three
crops). So in a flat opening year the program is close to break-even: no fee,
at most a small PLC payment on wheat, minus 5.7% sequestration.

The economics are not bounded in the same way on the upside: with the caller
price exploit, corn alone can reach the 12,500,000c gross cap (price about
40,850c/bu), net 11,787,500c after sequestration, and three crops 37,500,000c
gross / 35,362,500c net. This is an upper bound of the exploit, not a
profitability claim.

A missed acreage report costs up to 75,000c plus a reputation hit, which is
large relative to an ordinary year's payment.

## Invariants

`assertProgramsState` validates the two programs seams that tools mutate: the
application list (unique, non-empty strings) and the funds map (finite,
non-negative numbers). It does not validate `state.programs.baseAcres` or
`state.programs.aph`, nor the format of `fsa_paid:` / `program_docs_closed:`
markers. A malformed base-acre or APH value would pass the invariant and feed
the payment formula. The dispatcher and Night still re-validate the whole state
after each mutation, and a duplicate application key is rejected before it can
persist.

## Repeatability

The election marker, base acres, APH and ARC benchmark persist across the year
boundary; `fsa_paid:<year>:<crop>` is year-scoped, so a second season can pay
again. A second season must file a new current-year acreage report (eligibility
is year-scoped), but `close_program_documents` is already satisfied by the
first year's closure marker (FA-04). No enum or array is exhausted by a first
season. Runtime repeatability is **not re-probed**.

## Technical support vs economic result

- **Technical support:** the program can be driven end to end by source:
  elect, file acreage, record a benchmark, close documents, wait for Night 215
  and observe the payment. Partial due to FA-01..FA-06.
- **Economic result:** ARC/PLC is a small, capped support payment in a normal
  year (7,294c net on wheat in the flat-price illustration) and a large,
  caller-controllable one under the benchmark-price exploit. Neither generic
  reference profitability nor one seed establishes entity profitability.
  Actual seed-42 profitability is **not re-probed**.
