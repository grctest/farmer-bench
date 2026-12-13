# Non-crop asset-insurance farmer - agent-readiness audit

Source-only audit of FarmBench for the narrow strategy: insure buildings and
machinery under a non-crop policy, then test premium, coinsurance, notice,
inspection and lapse on an actual asset loss. Runtime behavior was **not
re-probed**; all claims are **source-verified** unless labelled otherwise.

## Audit frame (declared, not executed)

- Seed: `farmbench-audit-115` (fixed audit frame; no run executed)
- Ruleset: `standard`
- Opening scenario: standard opening farm
- Horizon: 365 days / four phases per day

## Index

| Document | Section-3 stage | Verdict |
| --- | --- | --- |
| [01-policy-authority.md](01-policy-authority.md) | Policy authority | Partially functional |
| [02-inspection.md](02-inspection.md) | Inspection | Not functional (no caller) |
| [03-loss.md](03-loss.md) | Loss | Partially functional |
| [04-claim.md](04-claim.md) | Claim | Partially functional |
| [05-lapse.md](05-lapse.md) | Lapse | Fully functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | INS-03 (High); INS-02, INS-04 (Medium) |
| [verification.md](verification.md) | Method, evidence, limits | - |

## Overall verdict

**Partially functional.** Policy maths (`coinsurancePayoutCents`,
`claimNoticeMet`, `nonCropLapsedYear`), premium billing and lapse are live, and
the prior INS-01 caller-`lossDay` defect is fixed. But the underwriter inspection
has no caller (INS-02), an incident opened for free is accepted as claim evidence
for any insured asset (INS-03), and re-enrolment restores coverage without the
missed premium (INS-04).
