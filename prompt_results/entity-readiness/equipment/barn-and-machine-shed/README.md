# Entity audit: Barn / machine shed

Scope: the `barn` (2000 sq_ft, condition 70, 2500000c) and `machine_shed` (3000 sq_ft,
condition 70, 2000000c) fixed structures, animal-housing capacity, equipment lay-up and
winter protection, storm/flood exposure, repair, resale and NAV. Source-first; no harness
run.

## Overall verdict

**Partially functional.** Original verdict -> enhanced verdict: **Partially functional ->
Partially functional** (unchanged; no new Critical/High evidence).

- **Technical support: Partially functional.** Housing capacity, the 20-head failed-barn
  loss, shed lay-up with square-footage limits, the 40% storm cap, the 15% flood exposure,
  flood protection and condition-based resale are all real and wired. But storm damage
  spares laid-up machines without rechecking the shed, and a failed machine shed is counted
  as lost animal housing.
- **Economic result: Not verifiable (source-only).** No fixed-seed probe was authorized.

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime behaviour **not re-probed**.

**Enhancement pass:** all four original findings re-derived from current source and confirmed;
two new Low findings added (two failed barns collapse to one 20-head loss; a storm clears paid
flood protection). Counts: 4 confirmed / 0 corrected / 0 invalidated / 2 new. No verdict change.

## Files

- [stage-01-04-identity-capability-conditions-settings.md](stage-01-04-identity-capability-conditions-settings.md)
- [stage-05-08-operation-wear-repair-winter.md](stage-05-08-operation-wear-repair-winter.md)
- [stage-09-12-interaction-resale-failure-economics.md](stage-09-12-interaction-resale-failure-economics.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 · High 0 · Medium 2 · Low 4 (after the enhancement pass).
