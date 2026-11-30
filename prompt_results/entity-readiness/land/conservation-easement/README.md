# Audit pack — conservation easement (`conservation-easement`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: C-02 — Partial-acre enrollment scales crop development rather than strictly excluding enrolled ac; C-01 — Annual payment is booked at enrollment, not on a documented annual payout day [Low]

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional**

## Technical support

The enterprise is live end to end: `LAND_ENTERPRISES` carries a conservation easement at 6,500¢/acre with a day-120 duty; `enrollLandEnterprise` binds one field to one id, rejects duplicate same-year enrollment, posts the annual payment once, and sets `enterpriseUse`/`enrolledAcres`; `croppingAcresForLandEnterprise` and `cropFullyCommittedForField` make committed fields skip crop development; `advanceLandEnterpriseNight` claws back a duty breach; `terminateLandEnterprise` restores acres and debits the 20% clawback once; `landEnterpriseNavBucket` feeds `computeNav`. Residual: partial-acre enrollment scales crop development rather than strictly excluding enrolled acres (C-02), and the annual payment is booked at enrollment rather than on a scheduled annual payout day (C-01).

## Economic results

Not established. Payment, clawback and NAV amounts are state-derived and source-verified; no fixed-seed 365-day run was re-probed.

## Persona / frame

AI agent auditing one narrow land enterprise through the public tool surface; seed/ruleset/horizon not probed.

## Entity identity

The conservation easement land enterprise (`conservation_easement`) in `LAND_ENTERPRISES`.

## Stage index

- [Stage 01 — Catalog identity](stage-01-catalog-identity.md)
- [Stage 02 — Acres removed](stage-02-acres-removed.md)
- [Stage 03 — Enrollment](stage-03-enrollment.md)
- [Stage 04 — Payment](stage-04-payment.md)
- [Stage 05 — Exit and clawback](stage-05-exit-and-clawback.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **C-02 [Medium]** — Partial-acre enrollment scales crop development by remaining/total acres instead of strictly excluding enrolled acres from every production path.
- **C-01 [Low]** — Annual payment is booked synchronously at enrollment; no documented annual payout day is executed by Night.

## Now-fixed items

None claimed from dated packs (this folder had no prior deliverables). All status below is derived from current source.

## Trace convention

`TOOL_REGISTRY` → `tools/registry/land-enterprises.ts` (`enroll_land_enterprise`, `terminate_land_enterprise`, `get_land_enterprise_status`, `honour_land_enterprise_duty`) → `engine/land-enterprises.ts` → `engine/events.ts#advanceLandEnterpriseNight` → observation → `engine/ledger.ts#postLedgerEntry` → `engine/scoring.ts#computeNav` → `assertStateInvariants`.
