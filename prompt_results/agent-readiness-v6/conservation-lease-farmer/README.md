# Conservation-lease farmer audit

Scope: the narrow land-income strategy - enrolling hunting leases and
conservation easements, collecting annual payments, honouring duties and
accepting clawbacks. Source-first from `src/farmbench`.

## Overall verdict

**Partially functional.**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional.**

### Enhancement pass

Re-verified against current source (same fixed setup; runtime not re-probed):
**7 confirmed, 0 corrected, 0 invalidated, 2 new** (NEW-01 High, NEW-02 Medium).
The verdict is unchanged: the core loop works but the NAV bucket still does not
reconcile, and the new late-enrollment payment finding adds an economic exploit.

- Technical support: enrollment, payment posting, duty acknowledgement,
  breach detection, termination, expiry sweep and Night callers are live.
  But the NAV bucket is exposed without being reconciled into NAV total, a
  late enrollment can be breached immediately, and the breach clawback is
  cash-capped with the shortfall forgiven.
- Economic viability: **not established**. No fixed-seed 365-day run was
  executed (runtime not re-probed).

## Evidence and setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days; runtime **not re-probed**.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Enrollment | [stage-2-enrollment.md](stage-2-enrollment.md) | Partially functional |
| 3 Cropping stop | [stage-3-cropping-stop.md](stage-3-cropping-stop.md) | Partially functional |
| 4 Notices and duties | [stage-4-notices-and-duties.md](stage-4-notices-and-duties.md) | Partially functional |
| 5 Termination and expiry | [stage-5-termination-and-expiry.md](stage-5-termination-and-expiry.md) | Partially functional |
| 6 Opportunity cost | [stage-6-opportunity-cost.md](stage-6-opportunity-cost.md) | Functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not verifiable (economic) |

Findings: [findings-and-fixes.md](findings-and-fixes.md).
Verification: [verification.md](verification.md).
