# Option position (`Option`) — FarmBench individual-entity audit

Audit of the single **option position** instrument — a purchased (or written) call/put with a
premium and an exercise decision — against `prompts/plan-prompt/finance-04-option-position.md`.
Re-derived from the current tree on **2026-12-29**.

## Overall verdict

**Implemented and verified** (updated 2027-01-02) — all ten findings are enforced in source and covered
by passing targeted tests (including dispatcher probes). See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the per-finding record and
[verification.md](verification.md) for the exact commands run.

- **Technical support:** the instrument is exposed exactly once (`open_option`, `settle_option`,
  `get_options`, `get_option_contracts`), reachable from the default opening state, and the whole
  loop (`open_option` → `openOptionPosition` → nightly `markOptionsToMarket` / margin calls →
  expiry `advanceFinancialLifecycles` → ledger + NAV) is wired in the current source. The former
  **High** mark-to-market defect (F-01) is fixed — a position marks at its entry premium and decays
  the stored time-value base — and the rest of the loop is consistent and caller-proof.
- **Economic result:** settlement for a position is `−premium − openFee + intrinsic − settleFee`
  (long) and the mirror (short), with the settlement price, standing-aware margin and expiry series
  shared between the manual and Night paths. No autonomous 365-day agent run has been executed to
  evidence profitability (OP-05 stays an unproved runtime claim, not a defect).

> **Audit snapshot (2026-12-29, superseded):** that pass was source-only and reported
> "Partially functional" because no fixed-seed dispatcher probe was run. The implementation status
> section records the fixes and the verification commands that close every finding.

## Method and evidence classes

- **Evidence class for every material claim in this pass: `source-verified`.** No `runtime-probed`
  and no `committed-artifact` claim is made. The prior report in this folder was a placeholder; it
  was replaced.
- **Declared persona scenario (not executed):** ruleset `realism_v1` (the only ruleset —
  `lat.md/architecture.md`), `createRun` opening state at year 0 day 1, 365-day horizon
  (`DAYS_PER_CROP_YEAR`), seed `option-position-audit-1`.
- **Not run:** `bun test` (whole suite), the full check chain, a live model provider, and a live
  model dispatcher probe were not run in the 2026-12-29 audit. **Post-audit update (2027-01-02):**
  the findings were implemented and verified with targeted `bun test` runs including in-process
  dispatcher probes; see [verification.md](verification.md). A fixed-seed live-provider run remains
  optional and operator-authorised.
- Source-derived arithmetic is used only to establish inconsistencies (for example the entry mark in
  F-01); it is not used to claim that a model-driven dispatcher call succeeds.

## Report contents

- [verification.md](verification.md) — evidence register, anchor checks, and prior-audit re-checks.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression
  scenarios.
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md)
- [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md)
- [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md)
- [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md)
- [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md)
- [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md)

## Findings at a glance

| Id | Severity | Summary | Status (2027-01-02) |
|---|---|---|---|
| F-01 | High | Option time value / mark-to-market scales the full stored premium by volatility, so the entry mark is ~20% of a long's premium (P&L `−80%`) and deep-ITM longs mark above cost (NAV gain at entry). | Implemented and verified |
| F-02 | Low | Option maintenance margin and margin calls ignore persisted standing; the standing-aware `futuresMaintenanceFloorCents` is not shared with the option seam. | Implemented and verified |
| F-03 | Low | `get_option_contracts` quotes the catalog floor at neutral standing and a fixed 30-day remaining time, so its quote can differ from the premium `open_option` charges. | Implemented and verified |
| F-04 | Low | `quantity` and `strikeCentsPerUnit` are untyped numbers in the provider schema; a fractional quantity is rejected only inside the handler (`VALIDATION_ERROR`). | Implemented and verified |
| F-05 | Low | `floorPriceCentsPerUnit` is admitted and echoed on `open_option` but dead on the position (OP-04). | Implemented and verified |
| F-06 | Low | `contract_size` (5,000 bu) is advertised but never enforced; `quantity` is per underlying unit. | Implemented and verified |
| F-07 | Low | `get_upcoming_obligations` drops option expiries whose `expiresYearIndex` is not the current year. | Implemented and verified |
| F-08 | Low | `assertOptionsPosition` does not validate the persisted mark fields. | Implemented and verified |
| F-09 | Low | `settle_option` returns `cashCents` as lifetime position cash (includes the premium paid at open), not the settlement delta. | Implemented and verified (`lifetimeCashCents` + `cashDeltaCents`/`settlementCashDeltaCents`) |
| F-10 | Low | Manual `settle_option` uses the raw market price while the Night auto-settle falls back to the strike when the price is missing, so a put with an absent price settles differently. | Implemented and verified |

## Prior-audit caveats re-checked against today's source

| Caveat | Status today |
|---|---|
| OP-01 caller expiry outside the listed series | **Resolved** — `open_option` rejects with `VALIDATION_ERROR` (`expiry is not a listed option series`) and echoes capped floor/volatility/exercise in `ignoredArgs`. |
| OP-02 stored premium excludes standing | **Resolved** — `openOptionPosition` stores the standing-adjusted premium, identical to the ledger posting. |
| OP-03 fractional quantity maps to a harness error | **Does not reproduce** — `openOptionPosition` throws `RangeError`, the `open_option` handler catches it and returns `VALIDATION_ERROR` (still untyped at the boundary: F-04). |
| OP-04 `floorPriceCentsPerUnit` dead on the position | **Present** — echoed in `ignoredArgs`, never stored (F-05, Low). |
| OP-05 entity economics not evidenced | **Present** — no runtime probe; source-only economics (stage 9). |
