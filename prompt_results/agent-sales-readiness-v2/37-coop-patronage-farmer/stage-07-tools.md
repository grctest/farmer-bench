# Stage 7 - Tools

**Question:** do the `src/farmbench/tools/registry/finance.ts` finance tools expose the co-op actions to the dispatcher?

**Answer:** yes, together with the community delivery tool and the observation read.

## What works (source-verified)

- Registered in `financeToolEntries` (`src/farmbench/tools/registry/finance.ts`): `get_coop_equity` (36), `join_coop` (36.1), `coop_capital_call` (36.2), `schedule_coop_capital_call` (36.25), `record_coop_failure` (36.26), `leave_coop` (36.3), `pay_coop_call` (36.35) (`:1962-2576`).
- `deliver_to_coop` is registered in the community group (`src/farmbench/tools/registry/community.ts:505`), and `get_coop_status` in the observe group (`src/farmbench/tools/registry/observe.ts:1535`).
- The dispatcher validates and invokes them through the normal path (`src/farmbench/runner/dispatcher.ts:1283-1303`, `:1458-1476`), and the enabling-tool references used in notices/observation (`pay_coop_call`, `get_coop_status`, `deliver_to_coop`, `join_coop`, `schedule_coop_capital_call`) resolve to registered names (`src/farmbench/engine/enabling-tool-integrity.ts`).
- The Night systems behind them are reached through the finance/lending systems, not the tools (`src/farmbench/engine/finance-system.ts:181`; `src/farmbench/engine/finance/lending-night.ts:118-122`).

## What is broken or missing for an agent

- **No tool exposes patronage components or pending bushels.** `get_coop_equity` shows equity and haircut value, not `deliveredBushels`/`patronizedBushels` or a pending distribution; the observation co-op block has no such fields either (`observe.ts:3840-3880`; `observe-views.ts:1390-1398`). With the Night path dead ([stage-04-night-posting.md](stage-04-night-posting.md)), the agent cannot tell whether a year-end distribution is pending.
- **The call-default debt is year-scoped in both the read and the payment tool (C37-03).**
- **`record_coop_failure` is a member-authored failure event (C37-04).**
- All co-op helpers in `coop.ts` have live callers (`patronageSplitCents`, `patronageCents`, `capitalCallCents`, `coopEquityValueCents`, `coopEquityFromState`, `membershipShareCents`, `coopDeparture`, `coopDaysSinceDeparture`, `coopCallDeferrals`, `coopFailureExposure`); no dead export was found there.

## How to fix

- Add a `get_coop_status` field set for delivered/patronized bushels and pending patronage.
- Enumerate outstanding call debt across years.
- Require an engine condition for `record_coop_failure` or mark it as a scenario lever.

## Evidence

- Source symbols: `financeToolEntries`, `communityToolEntries`, `observeToolEntries`, `enablingToolCoverageReport`.
- No dispatcher probe was run.
