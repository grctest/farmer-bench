# Hunting lease / conservation easement farmer audit

Lens: annual conservation easements and hunting leases pay into named ledger accounts,
remove acres from cropping, enforce duty days and claw back on early exit - a real land
enterprise, not a flat cash grant. Source-only audit of the current working tree; no
dispatcher probe was run (batch rules forbid it), so findings cite file/symbol pairs with
their live-caller chains.

- Fixed seed for the intended probe: `--seed 1` (not executed).
- Intended probe command: `bun run farmbench smoke --seed 1`, then
  `enroll_land_enterprise {fieldId, kind: "conservation_easement", acres}`, read
  `get_land_enterprise_status`, `honour_land_enterprise_duty`, and
  `terminate_land_enterprise {enrollmentId}`, diffing cash, NAV and ledger accounts.
- Observed ledger delta: **not re-probed**. No runtime numbers are claimed.

## Verdict

**Fail - not agent-ready.** Enrollment, duty acknowledgement, breach clawback and acre
removal are real, but the enroll/terminate pair can be cycled to repeat the annual payment
indefinitely, and the NAV line counts the same payment a second time. Severity counts:
High 1 / Medium 1 / Low 2.

## Index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Enrollment | [stage-2-enrollment.md](stage-2-enrollment.md) | works |
| 3 Acre removal | [stage-3-acre-removal.md](stage-3-acre-removal.md) | works with a partial-enrollment gap |
| 4 Termination | [stage-4-termination.md](stage-4-termination.md) | mint defect (re-enroll cycle) |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | mint defect (repeat pay, NAV double count) |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
