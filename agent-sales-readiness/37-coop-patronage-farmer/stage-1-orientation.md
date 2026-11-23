# Stage 1 — Orientation

The agent needs to see co-op membership, equity balance and any patronage due before it commits to a delivery season. Reads are mostly healthy: `buildObservation` publishes a co-op slice whenever the seam exists, and two dedicated tools return the haircut-valued equity. What is missing is a *forward-looking* number — expected patronage and whether this year's distribution has already posted — so the agent cannot plan around the day-365 payment from its observation alone.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:1137,1251-1262`) adds `coop: { equityCents, membershipShares, capitalCallCents, cashPatronageCents? }` whenever `state.extendedSystems.coop` exists; the shape is declared at `observe.ts:512-517` and the seam itself at `src/farmbench/engine/state/types.ts:238-244`. [[lat.md/tools#Observations]]
- `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1219-1244`, domain `observe`, phase `*`) returns `equityCents`, `equityValueCents` computed with `COOP_EQUITY_HAIRCUT_PCT`, `haircutPct`, `membershipShares`, `cashPatronageCents`, `capitalCallCents` and `lastPatronageYearIndex`. This is a state-derived read, not caller-supplied. [[lat.md/tool-catalog#Observation and memory]]
- `get_coop_equity` (`src/farmbench/tools/registry/finance.ts:1263-1297`) defaults to state equity and the published haircut, and reports both. [[lat.md/community-welfare#Cooperatives]]
- Once a call is scheduled, `get_upcoming_obligations` lists it: `coop_capital_call` is in the obligation kind list at `src/farmbench/engine/finance/obligations-night.ts:49`, and the scheduled-call/tool route is asserted in `tests/unit/tools/wave-c-coop.test.ts:216-224`. [[lat.md/finance#Obligations, tax, and bankruptcy]]

## What is broken or missing for an AI agent

- **No patronage-due projection.** Neither the `coop` slice (`observe.ts:1251-1262`) nor `get_coop_status` (`observe.ts:1225-1243`) computes expected patronage from eligible sales. The agent can only see `cashPatronageCents` *after* the distribution posts on day 365 (`src/farmbench/engine/finance/transfers-night.ts:28-38`). [[lat.md/marketing-channels]]
- **The observation omits the haircut and the posting year.** `buildObservation`'s coop view (`observe.ts:512-517`) has no `equityValueCents`, `haircutPct` or `lastPatronageYearIndex`, even though `get_coop_status` has all three; a text-only agent reading `get_observation` cannot tell whether this year's patronage has already fired.
- **`get_coop_equity` is caller-overridable.** `haircutPct` and `equityCents` are taken from tool arguments at `src/farmbench/tools/registry/finance.ts:1269-1281`, so an agent can be shown a valuation that disagrees with scoring's fixed 15% haircut (`src/farmbench/engine/scoring.ts:86-87`).
- The `COOP_STATUS` night notice (`src/farmbench/engine/finance/compliance-night.ts:270-285`) is a fixed string with no numbers — it is notice-only and cannot substitute for the missing view.

## How to fix

- Add `patronageDueCents`, `lastPatronageYearIndex` and `equityValueCents` to the `coop` view in `src/farmbench/engine/observe.ts:512-517,1251-1262`, computing the due amount from `accountBalanceCents(ledger,'crop_sales') + accountBalanceCents(ledger,'livestock_sales')` times the published rate used at `transfers-night.ts:36`. Add a matching observation alert with `tool: 'get_coop_status'`.
- Remove the `equityCents`/`haircutPct` overrides from `get_coop_equity` (`finance.ts:1269-1281`) or label the result `whatIf:true` alongside the authoritative `scoringHaircutPct`.
- Replace the static `COOP_STATUS` notice (`compliance-night.ts:270-285`) with state-derived fields (equity, shares, year posted) so the night feed is informative rather than ceremonial.

## Evidence

Source-verified: `observe.ts:512-517,1137,1251-1262`; `tools/registry/observe.ts:1219-1244`; `tools/registry/finance.ts:1263-1297`; `state/types.ts:238-244`; `transfers-night.ts:28-38`; `obligations-night.ts:49`; `wave-c-coop.test.ts:216-224`; `compliance-night.ts:270-285`; `scoring.ts:86-87`. Fixed-seed `--seed 1` no-op probe completed 1460 ticks but exercises no co-op read, so readiness here rests on source; see folder README.
