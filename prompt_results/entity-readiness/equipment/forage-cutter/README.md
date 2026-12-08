# Entity audit: `forage_cutter` ("Forage cutter/mower", T1 mower)

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard diversified
farm", horizon `365` days. Runtime is **not re-probed**.

## Overall verdict: Partially functional

Enhancement pass: verdict unchanged (Partially functional -> Partially
functional); 4 confirmed / 0 corrected / 0 invalidated / 1 new. The new finding
is NEW-01 (Medium): mow/rake completion silently no-ops on refusal.

The cutter is a catalog-real T1 mower with four operations and an exact
`[alfalfa, cover_mix]` crop scope; it is acquirable/leasable with a 7-day lead, its crop
scope is enforced at activation, and mowing, raking, baling, early-cut pricing and cover
termination all mutate persisted forage state. Full storage blocks baling, not the mow/rake
order, so cut material can be stranded in the windrow.

## Technical vs economic result
- **Technical support: Partial.**
- **Economic viability: Not established** (no 365-day reconciliation run).

## Files
- [stage-01-03-identity-acquisition.md](stage-01-03-identity-acquisition.md)
- [stage-04-06-conditions-settings-operation.md](stage-04-06-conditions-settings-operation.md)
- [stage-07-09-wear-repair-layup.md](stage-07-09-wear-repair-layup.md)
- [stage-10-13-enterprise-resale-failures.md](stage-10-13-enterprise-resale-failures.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
