# Score floor, bankruptcy, persistence, idle observation

Docs: `lat.md/scoring.md#NAV and outcomes`, `#Rankability and validity gates`;
`lat.md/runner-scripts.md#Lifecycle drivers`; `lat.md/validity.md#Baselines`.
Source: `src/farmbench/engine/scoring.ts#scoreFarmRun`/`#bankruptcyReason`,
`src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS`/`#driverWithinBand`,
`src/farmbench/runner/dispatcher-scripted.ts`, `src/farmbench/cli/commands/run.ts`,
`src/farmbench/engine/observe.ts#buildObservation`,
`src/farmbench/persistence/run-store.ts`.

## Bankruptcy is one authority - source-verified + runtime-probed

`bankruptcyReason` (`scoring.ts:1788`) returns the first applicable reason in a
fixed order: `loan_default`, `payment_failure_cascade`, `insolvent` after 3
negative-NAV days, or `persistent_negative_cash` after 5 days below -200,000c
with debt at the operating line; null means solvent. The dispatcher blocks
mutations on a terminated run (`BANKRUPT`), snapshots expose the same predicate,
and `scoreFarmRun` (`scoring.ts:1291`) treats bankruptcy as authoritative: a
caller-supplied `completed` cannot select the holding basis for a bankrupt
terminal state (`:1297-1300`).

After the 2-day no-op probe, `bankruptcyReason` was `null`; a full year was not
run, so "eventually terminal" is not asserted. The no-op band's 0.5 lower
bound is the guardrail that would catch a collapse.

## Dual-basis score - runtime-probed

`scoreFarmRun` always returns `openingBases {holding, forced}` and
`terminalBases {holding, forced}`; the terminal basis is holding only for a
completed outcome and forced otherwise; profit is terminal minus opening on the
same basis and `profitable = profitCents > 0`.

Measured on the 2-day no-op (seed 1, opening → day 3 morning):

| Basis | Opening | Terminal |
|---|---|---|
| Holding | 22,465,978c | 22,362,724c |
| Forced | 17,547,578c | 17,445,159c |

`profitCents = -103,254`, `profitable = false`, terminal basis holding
(outcome completed, not bankrupt). The two bases differ by ~4.9M cents, so a
report that published only one would be misleading - which is why both are
mandatory.

## The no-op band is a guardrail, not a floor - source-verified

`DRIVER_BANDS` for `noop_loop`/`null` is `minTerminalNavRatio: 0.5`,
`maxTerminalNavRatio: 1.5`, `basis: 'provisional-interim'`
(`lifecycle-drivers.ts:299-303`). A do-nothing farm may therefore end at up to
1.5x its opening NAV and still pass `driverWithinBand`. The measured short probe
is negative, but the band itself does not assert a no-op is unprofitable.

## Persistence - source-verified gap

`src/farmbench/cli/commands/run.ts:329` persists a scored run only for
`driver === 'scripted_farm_year'`; the no-op path returns its result directly
(`runDispatcherNoopYears` returns seed, steps, finalHash, navCents). No run
store or archive is written for the no-op CLI control, so the prompt's
"snapshots, run store and archive close cleanly" is not exercised by this
driver. `openRunStore` (`run-store.ts:281`) itself supports read-only and
read-write modes with forward migrations, but that is source-verified, not
probed here.

## Idle observation - source-verified + runtime-probed

A fresh farm with no employed hands still receives a `crewHint` pointing at
`hire_worker` (`observe.ts:2733` field, `:4379` value) and bounded
`visibleProfitOpportunities`. A play `brief` with no actions showed actionable
alerts (feed cover, elevator slots, machine service, nutrient concern, poultry
chores), deadlines and the full tool list - an idle agent is not left with an
empty observation.

## Verdict

- bankruptcy consistency: **guarded** (one predicate shared by dispatcher,
  snapshots and scoring)
- dual-basis score: **guarded** (both bases always returned, reconciled)
- strict score floor: **not asserted** (band allows 0.5-1.5)
- no-op persistence: **not exercised** (no store/archive on this driver)
- idle observation: **guarded** (alerts, deadlines, crew hint)
