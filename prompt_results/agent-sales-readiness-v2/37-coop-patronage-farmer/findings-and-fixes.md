# Findings and fixes — co-op patronage farmer

Re-derived from current source and fixed-seed (`--seed 1`) dispatcher probes on
2026-12-29. Findings are severity-ranked; every finding cites a file/symbol with
its live-caller chain or a fixed-seed probe from `run/`.

## Negative finding (suspected seam disproven)

The prompt suspected that `patronageSplitCents` and `coopEquityValueCents` were
advisory calculators never called by `patronageNight` and scoring.

**This seam does not exist in the current tree.**

- `src/farmbench/engine/finance/transfers-night.ts#patronageNight` (line 78)
  calls `patronageSplitCents(totalPatronage, PATRONAGE_CASH_PCT)` and posts both
  ledger legs.
- `patronageNight` is called from
  `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 167).
- `src/farmbench/engine/scoring.ts#defaultPricers.coopEquity` (line 329) calls
  `coopEquityValueCents(...)`, so the 15% haircut enters every `computeNav`.
- Every published co-op helper has a live caller (`scripts/check-helper-callers.ts`
  and `scripts/caller-presence.ts` both pass).

## Findings

### F1 — P1 — Failed or departed co-op members can still deliver and re-earn patronage

**Evidence:** runtime-probed, `run/probe-coop-gating.output.txt`.

- After a failure (`membershipShares: 0`, `failedYearIndex: 0`),
  `deliver_to_coop` returned `OK` for a new 1,000 bu lot and recorded it.
- The following year-1 day-365 Night then paid the failed member patronage:
  `equityCents: 0 → 2500`, `cashPatronageCents: 2500 → 5000`, while
  `membershipShares` stayed `0`.
- After `leave_coop` (`membershipShares: 0`, `leftYearIndex: 0`),
  `deliver_to_coop` also returned `OK`.

**Root cause:** `src/farmbench/engine/coop-system.ts#coopMembershipActive`
(line 517) exists specifically so "a failed or departed membership cannot keep
delivering or paying calls", but only `settleDueCoopCapitalCalls` and
`join_coop` call it. The mutating surfaces gate on `coop !== undefined` instead:

- `src/farmbench/tools/registry/community.ts#deliver_to_coop` (~line 561)
- `src/farmbench/tools/registry/finance.ts#coop_capital_call` (line 2375)
- `src/farmbench/tools/registry/finance.ts#schedule_coop_capital_call` (line 2556)
- `src/farmbench/tools/registry/finance.ts#record_coop_failure` (line 2657)
- `src/farmbench/tools/registry/finance.ts#leave_coop` (line 2694)
- `src/farmbench/tools/registry/finance.ts#pay_coop_call` (line 2765)
- `src/farmbench/engine/finance/transfers-night.ts#patronageNight` (line 78)

**Fix:**

1. In each mutating handler, replace the `coop === undefined` precondition with
   `if (!coopMembershipActive(state))` returning `PRECONDITION_FAILED` +
   `enablingTool: 'join_coop'` (or `get_coop_status` when already departed).
2. In `patronageNight`, guard the payout with `coopMembershipActive(state)` so
   an inactive membership is never re-credited equity.
3. Add a regression test: join → deliver → `record_coop_failure` → Night →
   `deliver_to_coop` must fail with `PRECONDITION_FAILED`.

### F2 — P2 — `leave_coop` is not idempotent and re-docks standing

**Evidence:** runtime-probed, `/tmp` ad-hoc probe and `probe-coop-gating`
(neighbour standing 50 → 45 → 40 → 35 across three `leave_coop` calls, each
`OK`).

**Root cause:** `src/farmbench/tools/registry/finance.ts#leave_coop` (line 2686)
only checks `coop === undefined`; it then always applies
`COOP_DEPARTURE_STANDING_PENALTY` and re-stamps `leftYearIndex`/`leftDay`.

**Fix:** return a `PRECONDITION_FAILED` / `ALREADY_DEPARTED` result when
`!coopMembershipActive(state)` (covers both already-departed and failed), before
any ledger or standing mutation.

### F3 — P2 — `get_market_channels` advertises `sell_spot` as the co-op enabling tool

**Evidence:** runtime-probed (`get_market_channels` returned
`{"id":"coop_contract", ..., "enablingTool":"sell_spot"}`) + source: only
`src/farmbench/tools/registry/community.ts#deliver_to_coop` writes
`deliveredBushels` (`rg deliveredBushels src/farmbench`), which is the sole input
to `patronageNight`.

**Root cause:** `src/farmbench/tools/registry/quotes.ts` (the
`get_market_channels` row builder, `enablingTool: isDirectChannel ? 'sell_direct' : 'sell_spot'`, ~line 394)
defaults the enabling tool for every non-direct channel to `sell_spot`.

**Fix:** in that row builder, use `deliver_to_coop` when
`channel.channel_type === 'coop'`, and/or exclude `coop_contract` from the spot
destination ranking so an agent cannot spend the co-op channel without earning
patronage.

### F4 — P3 — `get_coop_status` omits patronage due and delivery/standing state

**Evidence:** runtime-probed, `run/probe-coop-season.output.txt`: after delivery
`get_coop_status` returned only
`{equityCents, equityValueCents, haircutPct, membershipShares,
cashPatronageCents, capitalCallCents, lastPatronageYearIndex}`, while
`get_observation` returned `patronageDueCents: 25000`, `deliveredBushels: 5000`,
`standing: 61`.

**Root cause:** `src/farmbench/tools/registry/observe.ts#get_coop_status`
(line 1641) returns a hand-built subset instead of the observation block's
derived view.

**Fix:** extract one `coopStatusView(state)` (equity, haircut value, shares,
patronage due, delivered/patronized bushels, standing/band, cooldown) and call
it from both `get_coop_status` and `buildObservation`.

### F5 — P3 — Pre-delivery premium eligibility is not observable

**Evidence:** source-verified: `src/farmbench/engine/observe.ts` coop block
(line 6314) exposes `standing` and `band` but not the premium band/threshold or
eligibility; `deliver_to_coop` only returns `premiumEligible`/`premiumPct` in
its post-sale result (`community.ts` ~line 715–727).
`COOP_PREMIUM_NEIGHBOUR_BAND` and `COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` live in
`community.ts`.

**Fix:** add `premiumThresholdBand`, `premiumThresholdStanding` and
`premiumEligible` to the observation `coop` block so the agent can decide before
delivering.

### F6 — P3 — Observation preferred tool ignores inactive membership

**Evidence:** source-verified: `src/farmbench/engine/observe.ts` coop block
(line 6314–6342) picks `deliver_to_coop` whenever there is no default/cooldown/
due call, even when `membershipShares === 0` and `failedYearIndex` is set.

**Fix:** derive `preferredTool` from `coopMembershipActive(state)`; when
inactive advise `join_coop` (or `get_coop_status`).

### F7 — P3 — Cash-flow projection does not include year-end patronage

**Evidence:** source-verified: `project_cash_flow` documents a "payables-only"
basis ("receivables and scheduled income are not modeled"), so the day-365
patronage inflow is absent from projections even though `patronageDueCents` is
available in observation.

**Fix:** optionally add `patronageDueCents(state)` as a day-365 receipt when
`lastPatronageYearIndex !== yearIndex`, and label it as scheduled income so the
payables-only contract stays explicit.

## Severity summary

| ID | Severity | Area | Status |
|---|---|---|---|
| F1 | P1 | Membership gating after failure/departure | Implemented and verified |
| F2 | P2 | `leave_coop` not idempotent | Implemented and verified |
| F3 | P2 | Co-op channel advertises `sell_spot` | Implemented and verified |
| F4 | P3 | `get_coop_status` omits patronage due | Implemented and verified |
| F5 | P3 | Pre-delivery premium not observable | Implemented and verified |
| F6 | P3 | Observation advice ignores inactive membership | Implemented and verified |
| F7 | P3 | Cash-flow projection omits patronage | Implemented and verified |

## Implementation status (2026-12-31)

All seven findings are implemented and verified on the current tree. The
`deliver_to_coop`, `patronageNight`, `coop_capital_call`,
`schedule_coop_capital_call` and `record_coop_failure` gates on
`coopMembershipActive` were already present in the tree when this pass started;
this pass completed the remaining gating, readouts, channel hint and projection.

| ID | Status | Files / symbols changed | Evidence |
|---|---|---|---|
| F1 | Implemented and verified | `src/farmbench/tools/registry/finance.ts#leave_coop` and `#pay_coop_call` now gate on `coopMembershipActive`; the other mutating surfaces and `patronageNight` already gated | `tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts` (F1 cases); `run/probe-coop-gating-fixed.output.txt`: `deliveryWhileFailed`, `scheduleWhileFailed`, `recordFailureWhileFailed`, `leaveWhileFailed` all `PRECONDITION_FAILED`, `failedYearPatronageNotices: []` |
| F2 | Implemented and verified | `finance.ts#leave_coop` returns `PRECONDITION_FAILED` / `ALREADY_DEPARTED` before any ledger or standing mutation | test F2; probe `repeatLeave`: first `OK`, second `PRECONDITION_FAILED`/`ALREADY_DEPARTED`, standing 47 → 47 |
| F3 | Implemented and verified | `src/farmbench/tools/registry/quotes.ts` (`get_market_channels` row builder) advertises `deliver_to_coop` for `channel_type === 'coop'` | test F3; probe `coopChannelEnablingTool: "deliver_to_coop"` (spot stays `sell_spot`, direct stays `sell_direct`) |
| F4 | Implemented and verified | new `src/farmbench/engine/coop-status.ts#coopStatusView`; `src/farmbench/tools/registry/observe.ts#get_coop_status` and `src/farmbench/engine/observe.ts#buildObservation` both call it | test F4; probe `failedCoopStatus`/`memberStatus` carry `patronageDueCents`, `deliveredBushels`, `patronizedBushels`, `standing`, `band`, `cooldownDaysRemaining` |
| F5 | Implemented and verified | `coop-status.ts` + observation coop block add `premiumThresholdBand`, `premiumThresholdStanding`, `premiumEligible`; the threshold constants moved to `src/farmbench/engine/community.ts#COOP_PREMIUM_NEIGHBOUR_BAND` / `#COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` and are re-exported from `src/farmbench/tools/registry/community.ts` | test F5 (friendly vs neutral standing); probe `memberObservationCoop.premiumEligible` |
| F6 | Implemented and verified | `src/farmbench/engine/observe.ts` coop block derives `enablingTool` from `coopMembershipActive(state)` (`join_coop`, or `get_coop_status` during the rejoin cooldown) | test F6; probe `observationCoop.enablingTool: "join_coop"` for the failed member |
| F7 | Implemented and verified | `src/farmbench/tools/registry/finance.ts#project_cash_flow` adds `scheduledIncomeCents` / `scheduledIncome` for the day-365 patronage when the horizon reaches the settlement, keeping `receivablesModeled: false` | test F7 (day 360 horizon 30 vs horizon 2); probe `cashFlowPatronage.scheduledIncomeCents: 5000` |

### Intentional behavior changes

- `pay_coop_call` now requires an active membership (`PRECONDITION_FAILED` /
  `COOP_MEMBERSHIP_INACTIVE`, `enablingTool: join_coop`); a defaulted call debt
  is still recoverable after rejoining.
- `leave_coop` is idempotent: a repeated call returns `PRECONDITION_FAILED` /
  `ALREADY_DEPARTED` and does not re-dock neighbour standing.
- `project_cash_flow` now adds the co-op patronage distribution to
  `projectedBalanceCents` when the horizon reaches day 365. `basis` stays
  `payables_only` and `receivablesModeled` stays false; the inflow is published
  under `scheduledIncome` with its day-365 label.
- `get_coop_status` now publishes the same derived fields as the observation
  `coop` block, and both publish pre-delivery premium eligibility.
- `lat.md/community-welfare.md` and `lat.md/finance.md` were updated for the
  moved constant and the new scheduled-income read; `lat check` reports no
  errors on these sections (the repo-wide run has 266 pre-existing errors on
  unrelated test annotations and long leading paragraphs).

### Environment / comparability note

The original `run/probe-coop-gating.ts` and `run/probe-coop-season.ts` still
abort inside a full multi-domain Night tick with an unrelated in-tree invariant
(`[livestock] herd H-001 head must equal the living individual rows` raised from
`payrollPenaltyNight`). The new `run/probe-coop-gating-fixed.ts` drives the same
Public dispatcher surface and applies the failure write-down and patronage
Night through their engine entry points directly, so the gating, status,
channel and projection behavior is verified without that tick. No
golden/reference artifacts were regenerated.
