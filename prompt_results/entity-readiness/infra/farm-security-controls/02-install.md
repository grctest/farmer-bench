# 2 — Install

**Stage verdict: Partially functional.**

`installSecurityControl` posts one priced control, records a unique id, and rejects a duplicate site/control pair cleanly — but an expired control still occupies the record and permanently blocks a repurchase (`F-S4`), and the generated provider schema publishes neither a required-argument list nor a control enum (`F-S6`).

## Evidence matrix

| Gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Exposed | `install_security_control` | `farmSecurityToolEntries` (order 96.1, phase `M/A/E`) | — | — | tool schema via `exportToolSchemas` | — | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Reachable — site | same | `isValidSecuritySite` | none on refusal | — | `securityStatusView` | — | `src/farmbench/engine/farm-security.ts#isValidSecuritySite` | source-verified |
| Reachable — power | same | `powerAvailable` | none on refusal | power Night seam | `securityStatusView.powered` | — | `src/farmbench/engine/power-system.ts#powerAvailable` | source-verified |
| Reachable — cash | same | cash pre-check (`state.finance.cashCents < costCents`) | none on refusal | — | — | refusal leaves ledger untouched | `src/farmbench/engine/farm-security.ts#installSecurityControl` | source-verified |
| Executed | same | `installSecurityControl` | appends one `SecurityControlRecord` at `conditionPct: 100` | none | `securityStatusView.controls` | debits `repairs`, credits `cash` via `paySecurity` | `installSecurityControl` + `paySecurity` | source-verified |
| Observable | same | `securityStatusView` | none | — | per-control `daysRemaining`, `powered`, `conditionPct`, `coverage` | — | `src/farmbench/engine/farm-security.ts#securityControlView` | source-verified |
| Recoverable — duplicate | same | `DUPLICATE_CONTROL` | none | — | refusal code | — | `installSecurityControl` (same site+control) | source-verified |
| Recoverable — stale record | same | `DUPLICATE_CONTROL` also fires after persistence expiry | blocks re-buy | — | `daysRemaining: 0` | no new cost | `installSecurityControl` duplicate predicate | source-verified |
| Settled | same | `paySecurity` → `postLedgerEntry` | state copy | — | — | one balanced entry; NAV cash falls by the control cost | `src/farmbench/engine/farm-security.ts#paySecurity` | source-verified |
| Durable | same | `persistenceDays`/`conditionPct` | — | — | `daysRemaining` | — | `securityControlView` + `theftDeterrenceBreakdown` | source-verified |

## Trace

1. **Registry.** `install_security_control` is declared in `farmSecurityToolEntries` with domain `operations`, phase `M/A/E`, and args `siteId`/`site_id` and `controlId`/`control_id`.
2. **Handlers.** The wrapper runs `isSecurityControlId`, then `installSecurityControl(state, siteId, controlId, state.clock)`. `POWER_UNAVAILABLE` is remapped to `PRECONDITION_FAILED` with `reason` and `enablingTool: "refuel_generator"`.
3. **Engine guards, in order.** unknown product → unknown site → power → duplicate (site+control) → 12-record cap → cash. Each returns a specific code (`UNKNOWN_PRODUCT`, `UNKNOWN_SITE`, `POWER_UNAVAILABLE`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`).
4. **Mutation.** One `SecurityControlRecord` is appended with `installedYearIndex`/`installedDay` from the clock, `conditionPct: 100`, and id from `uniqueNoticeId('SEC-<site>-<control>', controls)`.
5. **Ledger.** `paySecurity` posts `repairs` debit / `cash` credit for `profile.costCents` and recomputes `finance.cashCents` from the ledger. There is no once-key guard, but the duplicate guard prevents a second identical purchase for the same site+control.
6. **Night.** No Night caller. The security state is validated by `assertSecurityState` on the invariant sweep.
7. **Observation.** `securityStatusView` projects each control with label, coverage, power requirement, powered state, persistence, `daysRemaining` and `conditionPct`; `projectAssetWatch`/`observe-views` also renders the perimeter read.

## Gate results

- **Exposed — partial.** Tool exists with a generated closed schema; the schema has no `required` list and no `control_id` enum (`F-S6`).
- **Reachable — yes.** Starting cash 10,000,000c covers every control price; `powerAvailable` is true when the power seam is absent or the grid is up.
- **Executed — yes.** One record per action and one cost posting.
- **Observable — yes.** Duplicate rejection is specific (`DUPLICATE_CONTROL`).
- **Settled — yes** (cost is expensed, not capitalised; see stage 5 for NAV).
- **Repeatable — no.** A control installed in year 9 day 10 is expired at year 10 day 11 (`elapsed > persistenceDays`), is skipped by `theftDeterrenceBreakdown`, but is never removed. Re-installing the same site+control returns `DUPLICATE_CONTROL` forever and consumes one of the 12 record slots (`F-S4`).

## Findings

- **F-S4 (Medium)** — expired controls are never pruned and block repurchase.
- **F-S6 (Medium)** — generated provider schema is incomplete for the install tool.

## Regression scenarios

- **Positive:** with cash ≥ 180,000c and power available, `install_security_control` at `yard` with `lighting` returns `OK`, cash falls by 180,000c, and `get_security_status` shows one control with `daysRemaining: 365`.
- **Negative:** repeating the same site+control returns `DUPLICATE_CONTROL` and files neither a second record nor a second ledger entry; after advancing past `installedDay + 365` the repurchase should return `OK` once `F-S4` is fixed (today it does not).
