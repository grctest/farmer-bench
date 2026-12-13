# Produce-holding grade-decay farmer - agentic readiness audit

Source audit of one narrow environmental lens: perishable vegetable and fruit lots losing
grade with holding time and clamp condition after harvest. Stored-grain moisture and mould
are covered elsewhere; this audit covers non-grain holding.

**Overall verdict: PASS WITH FINDINGS.** The decay is physical: the Night pass calls
`produceHoldingLoss` with the catalog profile, writes the persisted `storageLossPct`,
chilling share and grade back onto the lot, reduces `valueCents`, and the decayed grade is
priced by `GRADE_DISCOUNTS` through `effectiveGradeForLot` at every outlet. The defects are
that holding temperature is a static midpoint rather than the linked cooler or actual
weather, that a paid clamp-protection action is a no-op for produce, and that the
consolidated observation has no produce row or projected grade.

## Technical vs economic result

- **Technical:** exposed, reachable and mutating. Findings: 0 High, 3 Medium, 3 Low, all
  source-verified.
- **Economic:** grade decay lowers value and eventual sale price; a cool, humid hold lowers
  the loss. No paired clamp counterfactual is pre-built, and runtime was **not re-probed**.

## Fixed setup

Seed 1 (as suggested), standard opening restricted to perishable produce, 365-day horizon,
read from source only. No live model provider, no dispatcher probe, no game run.

## Index

| Document | Stage | Headline |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation | `hold_produce` reports hours/conditions/projection; consolidated observation has no produce row |
| [02-profile.md](02-profile.md) | Profile | Catalog `handling_class: produce` profile selected by crop id; committed pumpkin band is explicit |
| [03-decay.md](03-decay.md) | Decay | Night pass writes loss, chilling, grade and value; quantity is not reduced |
| [04-clamp.md](04-clamp.md) | Clamp | Cool/humid readings lower the loss; `protect_clamp` is a paid no-op for produce; cooler temp is ignored |
| [05-profit.md](05-profit.md) | Profit | Decayed grade prices lower at every outlet; no paired clamp counterfactual |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 6 findings: 3 Medium, 3 Low |
| [verification.md](verification.md) | Verification | What was checked, how, and what was not re-probed |

## Findings by severity

- Critical: 0
- High: 0
- Medium: 3 (PRD-01 cooler/weather ignored; PRD-02 paid `protect_clamp` no-op on
  produce; PRD-03 no produce row in consolidated observation)
- Low: 3 (PRD-04 immediate `chilled` grade at zero hours; PRD-05 no paired counterfactual;
  PRD-06 `hold_produce` can report zero projected loss before the first stored stamp)
