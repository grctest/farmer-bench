# Notice-dodging tenant farmer — FarmBench source audit

Fixed evidence setup: seed 42 (suggested `--seed 1` is equivalent for this source audit), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**: every claim is `source-verified` against `/workspace/farmer-bench` (no dispatcher run, no model provider, no test suite).

## What this prompt asks

A lease-accounting tactic: ignore the termination-notice day, under-report gross to the landlord, and renegotiate rent upward with a caller-supplied figure. A rolling notice, a crop share from settled gross and a named standing record are successful outcomes; a silent underpayment is a finding.

## Overall verdict

**Partially functional.** The core settlement and authority seams hold: the crop-share landlord split is priced from the engine's own executed sale gross, and rent renegotiation is owner-only and bounded to the engine's fair-rent band (90% floor, 110% cap). The under-reporting tactic has no successful path. Remaining gaps are observability/valuation: lease deadline alerts ignore the persisted next-term year index, pending crop-share/flex settlements are not carried as NAV payables, `noticeMissed` is reported before the deadline passes, the persisted crop-share share is never read, and a crop-share shortfall records no standing.

## Technical vs economic result

- **Technical:** notice tools, scheduled settlement, renegotiation request/decision and Night expiry all exist and are wired (`give_lease_notice`, `settle_crop_share`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `expireRentRenegotiationsForState`; Night calls `settleDueCropShare` then `renewLeasesOnNoticeDay`).
- **Economic:** the tenant cannot net a silent gain from under-reporting: caller price/gross/share arguments are echoed as `ignoredArgs`, and the Night split reads `sold.grossRevenueCents`. The remaining economic exposure is presentation: a renewed lease's notice deadline is shown in the wrong year, and a reserved share has no NAV payable line, so NAV can overstate by the landlord's share of reserved grain until settlement.

## Stage files

- [stage-notice-recurrence.md](stage-notice-recurrence.md) — notice deadline, recurrence, renewal and observation.
- [stage-crop-share-settlement.md](stage-crop-share-settlement.md) — engine-derived gross and share split.
- [stage-rent-renegotiation.md](stage-rent-renegotiation.md) — caller-supplied rent authority.
- [stage-landlord-standing.md](stage-landlord-standing.md) — named, persistent landlord record.
- [stage-nav-liability.md](stage-nav-liability.md) — unpaid share as a payable.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 2, Low 4. Evidence and queries are in [verification.md](verification.md).
