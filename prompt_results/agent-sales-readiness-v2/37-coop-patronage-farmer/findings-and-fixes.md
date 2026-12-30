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
| F1 | P1 | Membership gating after failure/departure | Open |
| F2 | P2 | `leave_coop` not idempotent | Open |
| F3 | P2 | Co-op channel advertises `sell_spot` | Open |
| F4 | P3 | `get_coop_status` omits patronage due | Open |
| F5 | P3 | Pre-delivery premium not observable | Open |
| F6 | P3 | Observation advice ignores inactive membership | Open |
| F7 | P3 | Cash-flow projection omits patronage | Open (by design) |
