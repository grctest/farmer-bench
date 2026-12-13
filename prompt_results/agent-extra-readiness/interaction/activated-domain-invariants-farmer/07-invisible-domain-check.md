# Stage 7 - Invisible-domain check

Prompt stage 7: flag any active domain that is stored in state but has no
validator, no opportunity or no night effect.

## Results

- **No domain lacks a validator.** Every real domain's state is reached by
  `assertStateInvariants` (stage 3).
- **`manure` has no opportunity** (AD-04): `activeDomains` reports it after an MMP filing
  (`active-domains.ts:26`), but no lever in `PROFIT_OPPORTUNITIES` mentions
  manure or an MMP.
- **`apiary`/`bees` have no night effect** (AD-01): no automation rule kind or
  asset targets hives, and the apiary system has no night-only branch
  (`bees.ts:1174` is the only phase branch, morning).
- **`bees` (and `farm`) have no capability entry** (AD-02), so the published
  capability readout cannot confirm them.
- **`aquaculture`, `machinery`, `manure` have a night pass but no automation
  rule**; they are not invisible, but the automation slice of the matrix is
  empty for them.
- **`storage` and `livestock` are fully covered** on all three axes.

## Are these real domains, not invented ones?

Yes - all eight names come from `activeDomains` itself
(`active-domains.ts:11-37`). No energy, protected-cultivation or other
non-domain was used.

## Severity

- AD-01 (apiary/bees/aquaculture automation gap): Medium - two enterprise
  domains have no standing-automation seam at all.
- AD-04 (manure opportunity): Low - the domain is still validated and has a
  night pass; only the opportunity axis is empty.
- AD-02 (capability rows): Low - display/validation metadata only.

## Fix

See `findings-and-fixes.md`. The shortest complete fix is: add the two
capability rows, one manure lever, and either an apiary/aquaculture automation
asset or an explicit documented limit.
