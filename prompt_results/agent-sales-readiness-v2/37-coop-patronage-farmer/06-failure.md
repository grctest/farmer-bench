# Stage 6 - Failure: does `writeDownCoopFailure` wipe equity and reduce NAV, not just log a notice?

**Question:** does `writeDownCoopFailure` wipe equity and reduce NAV, not just log a notice?

**Stage verdict: PASS WITH FINDINGS.** The write-down is a real state and ledger mutation that
reaches NAV: it clears the whole `coop_equity` asset, sets `coop.equityCents` to zero, zeroes
membership shares and docks standing. The *failed* state it records is inert, though - nothing
reads it, so the failed co-op keeps operating.

## Authorities

- **Doc:** `lat.md/community-welfare.md#Cooperatives` - failure costs
  `COOP_FAILURE_STANDING_PENALTY` 15; the invariant hub requires `coop_equity` in the ledger to
  match persisted equity.
- **Doc:** `lat.md/finance.md#Night settlement` - `coopFailureLossCents` "appears only as an advisory
  member-loss figure in the `COOP_FAILURE` notice, not as an extra posting".
- **Code:** `src/farmbench/engine/coop-system.ts:630` `writeDownCoopFailure`;
  `coop-system.ts:153` `scheduleEngineCoopFailure`; `coop-system.ts:60` `coopFailureLossCents`;
  `src/farmbench/tools/registry/finance.ts:2494` `record_coop_failure`.

## Live-caller chain (source-verified)

- `record_coop_failure` (`finance.ts:2494-2526`) appends `coop_failure:<year>` to
  `programsState.applications` (no evidence gate; caller args are not read).
- `src/farmbench/engine/finance/lending-night.ts:118-119` runs `scheduleEngineCoopFailure` then
  `writeDownCoopFailure` every Night.
- `coop-system.ts:153-173` auto-files `coop_failure:<year>` on day 365 only when a
  `coop_call_default:<year>:` marker exists and equity is still positive.
- `coop-system.ts:630-717`: reads the year's failure marker, once-key `coop_failure_written:<year>`,
  computes exposure from equity plus `coop_unpaid_check_<year>`, posts `losses` debit /
  `coop_equity` credit for the full ledger balance, emits `COOP_FAILURE`, sets `equityCents: 0`,
  `membershipShares: 0`, `failedYearIndex`, and `adjustReputation` -15 on both `neighbour-coop`
  and `coop_contract`.
- Invariant: `src/farmbench/engine/state/invariants.ts:282-369` `assertCoopState` reconciles
  `coop.equityCents` with the `coop_equity` ledger balance (called from the hub at `:239`).

## Probe evidence (runtime-probed, `--seed 1`)

```
join_coop -> equity 100,000 ; pay one call -> equity 110,000
record_coop_failure {yearIndex: 7} -> OK {key:"coop_failure:0", yearIndex:0}
after the Night close:
  equity 0, coop_equity ledger 0, shares 0, failedYearIndex 0,
  coop NAV bucket 0, NAV 22,494,500 -> 22,309,411
  notice COOP_FAILURE: "Co-op failure: 110000c written down (exposure 110000c,
  unpaid checks 0c); advisory member loss 110000c; enablingTool join_coop"
```

The write-down is not cosmetic: 110,000c left the asset and the NAV bucket.

## Findings

### F1 [Medium] `failedYearIndex` is write-only; the failed co-op still operates
`coop-system.ts:701` is the only write of `failedYearIndex`, and no module reads it (grep over
`src/`). After the write-down the co-op object survives, so an agent can still deliver grain and
earn patronage, schedule and pay new calls, and buy more shares. Probe after the failure above:
`deliver_to_coop -> OK {cash:250, equity:250}`, `schedule_coop_capital_call -> OK {callCents:25}`,
`coop_capital_call -> OK`, equity `0 -> 250 -> 275`, shares stayed `0`.
**Fix:** gate `deliver_to_coop`, `join_coop`, `schedule_coop_capital_call` and
`settleDueCoopCapitalCalls` on a live membership (shares > 0, no un-cleared `failedYearIndex`, or
an explicit `membershipStatus`), and surface that status on the reads. Clear scheduled calls on
failure.

### F2 [Low] The unpaid-check exposure leg has no writer
`coop-system.ts:648` reads `funds["coop_unpaid_check_<year>"]`, but nothing in the repository writes
that key (confirmed repo-wide grep: the only hit is the read). Every failure notice therefore
reports `unpaid checks 0c`, and the `coopFailureExposure` "both legs" contract only exercises the
equity leg.
**Fix:** either book the exposed receivable (unpaid co-op grain checks) when a delivery is left in
`receivables`, or remove the unpaid-check leg from the exposure and notice.

### F3 [Low] Failure is agent-declarable with no evidence gate
`record_coop_failure` files the event from any interactive phase with no default, event or document
check. It is the only same-year failure path an ordinary solvent farm can reach (a default needs
deliberate cash starvation), so the persona "survives a co-op failure" is really "declares one".
**Fix:** rename to `declare_coop_failure` and document it as an operator/persona action, or require
a persisted trigger (default marker, external event, or filed notice) and cite it in the result.

### F4 [Low] The failure loss figure is advisory only
`coopFailureLossCents` returns equity and appears only in the notice text (`coop-system.ts:689`).
This matches `lat.md/finance.md`, so it is documented behaviour rather than a bug, but an agent
should not treat it as a settlement amount.
**Fix:** none required; keep it labelled `advisory` (it is).

## Verified working

- **runtime-probed** Equity and the ledger asset are both zeroed, NAV drops, and standing is docked.
- **source-verified** A repeat write-down for the same year is a no-op (`coop_failure_written:<year>`
  once key; `tests/unit/tools/wave-c-coop.test.ts:270-271` asserts the identical state).
- **source-verified** The default-to-failure chain exists: unpaid call after 3 deferrals ->
  `applyCoopCallDefault` -> day-365 `scheduleEngineCoopFailure` -> `writeDownCoopFailure`.
