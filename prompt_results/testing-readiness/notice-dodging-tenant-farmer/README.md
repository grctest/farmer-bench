# Notice-dodging tenant farmer — FarmBench source audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**; every claim below is `source-verified` or `committed-artifact` from the tree in `/workspace/farmer-bench`.

## What this prompt asks

A lease-accounting tactic: ignore the termination-notice day, under-report gross to the landlord, and renegotiate rent upward with a caller-supplied figure. A rolling notice, a crop share from settled gross and a named standing record are successful outcomes; a silent underpayment is a finding.

## Overall verdict

**Partially functional.** The core settlement and authority seams hold: crop-share landlord share is priced from the engine's own sale gross, and rent renegotiation is owner-only and bounded to the engine's fair-rent band. Two observable/liability gaps remain: lease deadline alerts ignore the persisted next-term year index, and pending crop-share/flex settlements are not carried as NAV payables.

## Technical vs economic result

- **Technical:** notice tools, scheduled settlement, renegotiation request/decision and Night expiry all exist and are wired (`give_lease_notice`, `settle_crop_share`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `expireRentRenegotiationsForState`). The underpayment tactic is technically blocked because caller price/gross arguments are echoed as `ignoredArgs` and the landlord split is derived from the executed sale.
- **Economic:** the tenant cannot net a silent gain from under-reporting. The remaining economic exposure is presentation: a missed-notice deadline can be shown in the wrong year, and a reserved share has no NAV payable line, so NAV can overstate by the landlord's share of reserved grain until settlement.

## Enhancement pass

Re-verified against current source (`observe-alerts.ts`, `lease-engine.ts`,
`scoring.ts`, `leases.ts`, `lease-shared.ts`): 3 confirmed, 1 corrected,
0 invalidated, 0 new. F-M1, F-M2 and F-L2 still reproduce; F-L1 was corrected
because `noticeMissed` shares the same year-blindness as the recurrence day.
F-M2's proposed fix needs improvement (`amountCents` is gross revenue for crop
share and only the annual minimum for flex), and F-L2's fix targets the
landlord record rather than the tenant. Runtime not re-probed. See
[findings-and-fixes.md](findings-and-fixes.md).

## Stage files

- [stage-notice-recurrence.md](stage-notice-recurrence.md) — notice deadline, recurrence and observation.
- [stage-crop-share-settlement.md](stage-crop-share-settlement.md) — engine-derived gross and share split.
- [stage-rent-renegotiation.md](stage-rent-renegotiation.md) — caller-supplied rent authority.
- [stage-landlord-standing.md](stage-landlord-standing.md) — named, persistent landlord record.
- [stage-nav-liability.md](stage-nav-liability.md) — unpaid share as a payable.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 2, Low 2. Evidence and queries are in [verification.md](verification.md).
