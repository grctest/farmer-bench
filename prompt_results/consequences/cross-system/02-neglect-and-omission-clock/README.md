# Consequence audit 02 — neglect and omission clock

## Scope
Audits what happens when a required chore, delayed pass, skipped harvest or missed milking is not
done, and how neglect compounds across ticks, phases and years. A clock counts only when a missed
action advances a persisted counter, changes settlement, and is observable before loss is
irreversible.

## Run identity
| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `standard` |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (730 for multi-season neglect); `realism_v1` only where per-animal/per-zone detail matters |

## Evidence classes
source-verified · committed-artifact · historical · **runtime-probed: none** (runtime not re-probed).

## Overall verdict
**Partially functional (technical support); Fully functional (economic basis).**
Every audited omission surface has a real clock and a settlement reader. The material gap is that the
exactly-once guards for care are backed by a bounded ring buffer that can be overrun in one day.

## Enhancement pass
Verdict unchanged: Partially functional (technical support) / Fully functional (economic basis).
Counts: 4 confirmed / 1 corrected / 0 invalidated / 1 new. F4 line corrected to `care.ts:712-719`
and widened to partial stamp pairs; NEW-01 records that a care ledger lacking feed/water stamps
skips the neglect penalty. See `findings-and-fixes.md`.

## Technical-support result
- Care ages, neglect penalty, mortality debt, missed-milking factor, machine wear/service, paused
  orders, waste liability and owner fatigue all have live writers and readers.
- `careStatus.healthPenaltyPerDay` is consumed at `livestock-tick.ts:578` and `livestock-welfare.ts:172`,
  so neglect reaches welfare/NAV, not only a notice.
- Gaps: bounded care log (F1); `pausedDays` NaN edge on corrupt state (F2); ledger-scoped neglect flag (F3).

## Economic result
Mortality debt posts as integer head loss, waste liability is capped per Night pass, and paused-order
cancellation books sunk cost through `postLedgerEntry`. No cash is minted by a repeated chore.

## Coverage caveats
- `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`
  named by the contract are absent from this checkout.
- No prior audit exists for this prompt id.
- Multi-season (730-day) and seed 2/3 behaviour is source-derived only.
