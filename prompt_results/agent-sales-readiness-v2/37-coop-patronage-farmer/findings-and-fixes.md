# Findings and fixes - 37 co-op patronage farmer

Severity-ranked, source-verified findings. **No runtime probe was run in this batch.** See [verification.md](verification.md).

Counts: **0 High, 3 Medium, 3 Low, 0 Critical.**

---

## Medium

### C37-01 - The Night patronage distribution never has eligible bushels

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `patronageNight` computes `eligibleBushels = deliveredBushels − patronizedBushels` (`src/farmbench/engine/finance/transfers-night.ts:83-86`). The only writer of `deliveredBushels`, `deliver_to_coop`, increments `deliveredBushels` and `patronizedBushels` together because it pays the split at delivery (`src/farmbench/tools/registry/community.ts:742-783`, `:814-817`). The day-365 branch (`transfers-night.ts:72-176`) therefore never posts in a reachable state. Checked-in Night tests inject `deliveredBushels` without `patronizedBushels` (`tests/unit/engine/enh-night-exactly-once.test.ts:51-75`; `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:380-414`).
- **Why it matters:** two patronage authorities exist for one event; the documented Night settlement, its once keys, `lastPatronageYearIndex` and its notice are dead. An agent waiting for the year-end distribution waits for nothing.
- **Exact fix:** choose one authority. Either stop paying/marking patronized at delivery and let Night settle, or delete the Night split branch, its once keys and notice and document that patronage settles at delivery.
- **Positive regression:** a real co-op delivery followed by day-365 Night posts exactly one cash/equity split.
- **Negative regression:** a second Night on the same state posts nothing.

### C37-02 - Departure leaves the membership record active for capital calls

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `leave_coop` keeps the `coop` object with equity 0 and shares 0 (`src/farmbench/tools/registry/finance.ts:2446-2462`); `settleDueCoopCapitalCalls` and the `coop_capital_call` tool gate only on `coop !== undefined` (`src/farmbench/engine/coop-system.ts:353-354`; `finance.ts:2120-2127`).
- **Why it matters:** an outstanding call can still take cash from a departed member, and paying it revives equity in a co-op the agent left.
- **Exact fix:** cancel or settle outstanding calls on departure (or refuse departure while one is pending), and gate call settlement on `membershipShares > 0`.
- **Positive regression:** after leaving, advancing past the call day takes no cash.
- **Negative regression:** an active member still settles the call.

### C37-03 - Defaulted call debt is stranded across the year boundary

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** the debt is stored at `coopCallDebtKey(yearIndex)` (`src/farmbench/engine/coop-system.ts:185-188`, `:233-238`); `pay_coop_call` and `coopDefaultExposure` read only the current year's key (`finance.ts:2496-2500`; `coop-system.ts:311-337`).
- **Why it matters:** an unpaid defaulted call becomes invisible and unpayable at the next year, although the standing penalty was already applied and the equity was already written down.
- **Exact fix:** enumerate all `coop_call_default_cents:*` keys in the readout and let `pay_coop_call` settle a named year (or carry the debt forward).
- **Positive regression:** a default recorded in year 0 can be paid in year 1.
- **Negative regression:** paying it clears the marker and restores equity exactly once.

---

## Low

### C37-04 - Failure is agent-declarable with no evidence and re-entry is not gated

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `record_coop_failure` only requires a co-op record and a new year key (`finance.ts:2379-2403`); `join_coop` checks only the departure cooldown (`finance.ts:2023-2038`), not a failed year.
- **Why it matters:** an agent can fabricate a world event and immediately rejoin after the write-down. It is self-harm, not a mint, but it is an unearned state write.
- **Exact fix:** require an engine trigger (a defaulted call) for the write-down, or label it a scenario lever and gate re-entry after failure.
- **Positive regression:** a failure without a trigger is refused (or explicitly marked a scenario action).
- **Negative regression:** a defaulted call still fails the co-op at year end.

### C37-05 - Odd-cent patronage splits are not exactly half

- **Evidence class:** source-verified (arithmetic).
- **Evidence:** `cashCents = round(total × 0.5)`, `equityCents = total − cash` (`src/farmbench/engine/coop.ts:83-87`); an odd total gives cash the extra cent (5 -> 3/2).
- **Why it matters:** the documented "half cash and half equity" holds only for even totals.
- **Exact fix:** state the rounding rule in the docblock, or floor cash and give the remainder to equity.
- **Positive regression:** the documented rule matches the code for odd cents.
- **Negative regression:** total cents are unchanged.

### C37-06 - No 365-day evidence

- **Evidence class:** source-verified (checked-in artifact plus test source).
- **Evidence:** `docs/reference/scripted-year-baseline.json` (seed 1, 365 days) has no co-op scenario; the unit tests that cover the pieces were not run in this batch, and the Night patronage tests rely on an injected state the tool cannot produce (C37-01).
- **Why it matters:** the full-season claim is not regression-protected.
- **Exact fix:** add the probe in [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) as a reference scenario.
- **Positive regression:** the artifact records the split, call, default, departure and failure cash/NAV deltas.
- **Negative regression:** existing reference scenarios stay unchanged.
