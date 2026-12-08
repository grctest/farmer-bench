# Entity audit: `skid_loader` ("Skid loader", T1 loader)

Fixed evidence setup for every claim here: seed `42`, current ruleset, opening scenario
"standard diversified farm", horizon `365` days. Runtime behaviour is **not re-probed**:
no dispatcher probe was authorised and none was run. All findings are source-derived.

## Overall verdict: Partially functional -> Partially functional (unchanged)

### Enhancement pass

Re-verified against current source: 2 confirmed / 2 corrected (severity) / 0 invalidated / 1 new. The attachment-gate gap is unchanged; SL-03 and SL-04 were re-graded Low -> Medium and one new parallel-authority defect was added. Runtime not re-probed.

The base machine is fully represented in the catalog, can be bought/leased/sold/auctioned,
burns fuel against a real tank, accumulates wear and service hours, breaks down, repairs,
lays up, and its `construct` work order has a real persisted effect on structure condition
and resale. The remaining gaps are in attachment distinctness and in several numeric
premises that no longer match source.

## Technical vs economic result

- **Technical support: Partial.** Core loop is wired end to end (source-verified). The
  attachment gate is not universal, and cold-season wear/cold-exposure figures differ
  from the documented premise.
- **Economic viability: Not established.** A fixed-seed 365-day reconciliation was not
  run. Source arithmetic cannot prove that a loader construction year is profitable.

## Files

- [stage-01-03-identity-acquisition.md](stage-01-03-identity-acquisition.md)
- [stage-04-06-conditions-settings-operation.md](stage-04-06-conditions-settings-operation.md)
- [stage-07-09-wear-repair-layup.md](stage-07-09-wear-repair-layup.md)
- [stage-10-13-enterprise-resale-failures.md](stage-10-13-enterprise-resale-failures.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
