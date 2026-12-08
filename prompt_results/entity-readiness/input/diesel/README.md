# Diesel (`diesel`) — entity readiness audit

Fixed evidence setup: seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; findings are source-derived.

## Overall verdict: **Partially functional**

(original verdict -> enhanced verdict: **Partially functional -> Partially functional**, unchanged. Enhancement pass counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new (NEW-01, High: caller `grade` label sets `winterDiesel` without a lot-grade check).)

- **Technical support: Partial.** The pricing and tank loop is real and coherent: one catalog/shock/macro quote (`dieselQuoteCentsPerL`), volume-only bulk tiers, a 2,000 L yard cap, a 5 L machine reserve, and active-only shock pricing. But the shared fuel-lot quality gate is wired only to sale, collateral and insurance outlets; the `burn` outlet (yard draw-down and machine refuel) never runs it, so a contaminated or summer-grade lot can still be burned.
- **Economic result: Not evidenced.** Fuel price provenance is low confidence and no fixed-seed season was run.

## Index

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | 1 catalog identity |
| [stage-02-delivery-pricing.md](./stage-02-delivery-pricing.md) | 2 delivery pricing |
| [stage-03-tank-bound.md](./stage-03-tank-bound.md) | 3 tank bound |
| [stage-04-burn-authority.md](./stage-04-burn-authority.md) | 4 burn authority |
| [stage-05-shock-behaviour.md](./stage-05-shock-behaviour.md) | 5 shock behaviour |
| [findings-and-fixes.md](./findings-and-fixes.md) | Findings |
| [verification.md](./verification.md) | Verification |

## Headline findings
- **DIE-01 (High)** The `burn` fuel-lot outlet has no live caller: `consumeDiesel` and machine refuel never run `fuelLotOutletGate`, so contaminated/summer diesel can be burned.
- **DIE-02 (Low)** `refuelTank`'s default overload silently clamps overflow; the refuel tool relies on pre-clamped `fill`, so this is a latent footgun.
- **DIE-03 (Low)** `fuelDeliveryCostCents` silently floors a caller price to the catalog base instead of rejecting a sub-floor value.
- **DIE-04 (Medium)** Economics not attributable.
- **NEW-01 (High, enhancement pass)** `refuel` trusts the caller's `grade` and stamps `winterDiesel` without checking the drawn lot's grade.
