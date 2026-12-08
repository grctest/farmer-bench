# Storm-tile-blowout farmer — agentic readiness audit

Lens: storm-driven tile blowouts, drainage-capacity loss, repair, and waterway sediment.
Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: **not re-probed** (no dispatcher probe authorized). Evidence is source-verified and committed-artifact.

## Overall verdict: Partially functional

The storm → blowout → capacity loss → repair loop is real and wired into the live agronomy tick and
public tools. The economic and recovery loop is only partly closed: a repair restores tile condition
and clears the blowout but **never restores the grassed waterway** that the blowout degraded, so
erosion/sediment loss persists for the rest of the season, and the drainage status tool advertises a
non-existent enabling tool for outlet work.

- Technical result: live mutation and settlement exist for blowout (`applyTileBlowout`), capacity
  (`effectiveDrainageCoefficientMmPerDay`), repair (`repair_tile`), night sediment debit, and
  observation (`get_drainage_status`). The waterway-condition half of the blowout is not recoverable.
- Economic result: repair is priced at 8% of per-acre install cost (consequential), but the long-run
  waterway sediment cost is irreversible after a blowout, so the profit lens is asymmetric rather
  than fully settled. Not re-probed.

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

### Enhancement pass

Re-verified against current source: 2 findings confirmed, 1 corrected (F-49-L1: `manage_water` does exist as the livestock water tool; the drainage hint is wrong-domain rather than dangling), 0 invalidated, 1 new (NEW-01, Medium: the drainage status blowout probability uses regional weather without drought suppression, unlike the live per-field roll). No runtime probe; runtime not re-probed.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial |
| 2 Storm signal | [stage-2-storm-signal.md](stage-2-storm-signal.md) | Functional |
| 3 Blowout | [stage-3-blowout.md](stage-3-blowout.md) | Functional |
| 4 Repair | [stage-4-repair.md](stage-4-repair.md) | Partial |
| 5 Nightly wiring | [stage-5-nightly-wiring.md](stage-5-nightly-wiring.md) | Functional |
| 6 Sediment | [stage-6-sediment.md](stage-6-sediment.md) | Partial |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes.
- [verification.md](verification.md) — what was verified, what was not, queries and evidence classes.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 (was 1; NEW-01 added) |
| Low | 1 |
