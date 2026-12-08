# Entity audit: `lime_capable_spreader` ("Lime-capable spreader", T1 spreader)

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard diversified
farm", horizon `365` days. Runtime is **not re-probed**; no dispatcher probe was
authorised and none was run.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged).

### Enhancement pass

5 findings confirmed (LS-01..LS-05), 0 corrected, 0 invalidated, 1 new (NEW-01: zone-scoped lime discloses a full-field expected pH delta). Runtime not re-probed.

The machine is catalog-real, acquirable (buy/lease with a 7-day lead), configurable with
the `lime_spreader_kit`, usable for a spreader-gated lime work order, and the lime pass
actually moves persisted soil pH, consumes lime inventory and posts the expense. The
hopper capacity is disclosure only and the agronomic-sufficiency/staleness check is not a
booking gate.

## Technical vs economic result

- **Technical support: Partial.** The lime loop is wired and settles; the 400 kg hopper
  does not cap a pass and a sufficient-pH field is not refused below 7.0.
- **Economic viability: Not established.** No 365-day reconciliation was run.

## Files

- [stage-01-03-identity-acquisition.md](stage-01-03-identity-acquisition.md)
- [stage-04-06-conditions-settings-operation.md](stage-04-06-conditions-settings-operation.md)
- [stage-07-09-wear-repair-layup.md](stage-07-09-wear-repair-layup.md)
- [stage-10-13-enterprise-resale-failures.md](stage-10-13-enterprise-resale-failures.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
