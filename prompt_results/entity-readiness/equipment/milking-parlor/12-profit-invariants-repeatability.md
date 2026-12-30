# Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year (purchase or lease, maintenance, repairs,
lay-up, discarded milk) against shipped milk receipts and ending NAV; repeat a
second year to prove condition, mastitis history and withdrawal state persist;
drive guard paths and confirm `assertStateInvariants`, `postLedgerEntry` and
`runTick` hold. Report technical support and economic viability separately.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | All inputs and outputs are provider-visible; `get_financials`/`scoreFarmRun` expose NAV. Evidence: source-verified. |
| Reachable | Pass | A full year can be driven through the existing tools; the season/phase clock is in `runTick`. Evidence: source-verified. |
| Executed | Not probed | No fixed-seed dispatcher or 365-day run was executed in this pass. `runTick` runs the canonical system order (machinery is system 9) and calls `assertStateInvariants` at the end. Evidence: source-verified (code path only). |
| Effective | Not probed | Source shows the state persists across ticks and years (machine condition/hours, `milkingsPerDay`, SCC/mastitis, withdrawal ticks are absolute ordinals, lay-up through-year stamps). Numeric reconciliation is unverified. Evidence: source-verified. |
| Observable & recoverable | Pass (source) | Observations/status tools disclose parlor condition, milkings due/done/missed, SCC, mastitis, withdrawal and enabling tools. Evidence: source-verified. |
| Settled & durable | Pass (source) | `postLedgerEntry` double-entry is used by every settlement; `assertStateInvariants` runs on the post-invoke state in `runner/dispatcher.ts`; `scoreFarmRun` includes machinery resale in NAV; lease expiry removes the asset. Evidence: source-verified. |
| Repeatable | Not probed | No second-year run was executed. Source shows year-safe ordinals (`dayOrdinal`, `yearIndex*365+day`), but persistence across the boundary was not exercised. Evidence: source-verified. |

## What is verified in source

- `runTick` runs the canonical 16-system order and validates invariants.
- `assertStateInvariants` is also called on the post-invoke state in the
  dispatcher (resolving the "invariants only at boundaries" concern).
- `postLedgerEntry` is the single ledger writer; repairs, lay-up, maintenance
  and milk settlement are balanced entries.
- `scoreFarmRun` counts `machinery` resale in holding NAV; machinery is also in
  the liquidation basis.
- `yearIndex`-absolute ordinals are used for calibration, lay-up, lease expiry
  and withdrawal, so a second year should not reset those seams.

## Verdict

**Not verifiable** (source-only). Technical support: substantial but partial
(see findings). Economic result: not established — no seed or 365-day run was
probed, and generic reference profitability is not evidence of parlor viability.

## Findings

- The per-stage findings apply (notably MP-F01, MP-F02, MP-F03, MP-F04, MP-F06,
  MP-F07).
- No runtime evidence is claimed for cash/NAV reconciliation or second-year
  persistence.

