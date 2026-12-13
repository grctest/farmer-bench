# Non-crop insurance claim farmer audit

Lens: policy encode/decode, the 80% coinsurance requirement and the 30-day claim-notice
rule turn a damaged bin or structure into a real, bounded indemnity. Source-only audit of
the current working tree; no dispatcher probe was run (batch rules forbid it), so findings
cite file/symbol pairs with their live-caller chains.

- Fixed seed for the intended probe: `--seed 1` (not executed).
- Intended probe command: `bun run farmbench smoke --seed 1`, then
  `enroll_non_crop_policy {policyId, sumInsuredCents}`, `get_non_crop_insurance`,
  a recorded incident/event, `claim_non_crop_loss`, and a second claim on the same loss.
- Observed ledger delta: **not re-probed**. No runtime numbers are claimed.

## Verdict

**Partial - the policy, coinsurance, notice window and bounded payout are real, but the
claim's evidence basis is not bound tightly enough.** A recorded incident of any kind can
back a claim on any policy, and one loss can be claimed twice through its incident and
event references. Severity counts: High 0 / Medium 2 / Low 2.

## Index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Policy integrity | [stage-1-policy-integrity.md](stage-1-policy-integrity.md) | works |
| 2 Coinsurance | [stage-2-coinsurance.md](stage-2-coinsurance.md) | works with a valuation caveat |
| 3 Notice window | [stage-3-notice-window.md](stage-3-notice-window.md) | works |
| 4 Bounded recovery | [stage-4-bounded-recovery.md](stage-4-bounded-recovery.md) | works with an asset-binding gap |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | works with a duplicate-claim gap (not re-probed) |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
