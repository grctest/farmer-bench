# Entity audit: government program `feed_disaster`

Narrow-entity audit of the feed disaster-aid program and its filing-bound payment path,
source-first, with no runtime probe.

- **Fixed evidence setup**: seed 42, current ruleset, opening scenario "standard
  diversified farm", horizon 365 days.
- **Runtime behaviour**: *not re-probed*. All claims are **source-verified** unless
  labelled otherwise.

## Overall verdict

**Partially functional.**

- **Technical support**: the live path is `file_disaster_aid_documents` ->
  `claim_disaster_aid`, which is event-linked, notice-window checked, document checked,
  acre- and pool-capped, deduped per event/field/year, and settled by
  `grantReceiptsNight` from a receivable. `apply_grant` no longer pays feed aid (it
  returns `UNSUPPORTED`), so the earlier ungated authority (FD-01) is resolved in current
  source. Remaining defects: the shared recovery cap and dedupe key use a caller-chosen
  `fieldId`, the 45-day lag is truncated at year end, the status tool hides events until
  a filing exists, the filing tool demands more documents than the claim requires, and
  the 30-day notice is checked against a caller-supplied `reportedDay` rather than the
  clock (NEW-01).
- **Economic result**: pays `acres × 12,000 c` (provisional) bounded by a 3,000,000 c
  feed pool and a shared per-event recovery cap; the payment is real, once per key, but
  the key scoping lets the same loss be recovered under two keys.

## Enhancement pass

Re-verified against current source (no runtime probe): verdict unchanged
(Partially functional -> Partially functional). Counts: **4 confirmed, 2 corrected,
0 invalidated, 2 new**. See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Program identity | [stage-1-program-identity.md](stage-1-program-identity.md) | Fully functional |
| 2 Loss authority | [stage-2-loss-authority.md](stage-2-loss-authority.md) | Partially functional |
| 3 Documents and notice | [stage-3-documents-and-notice.md](stage-3-documents-and-notice.md) | Partially functional |
| 4 Lag and dedupe | [stage-4-lag-and-dedupe.md](stage-4-lag-and-dedupe.md) | Partially functional |
| 5 Payment and cap | [stage-5-payment-and-cap.md](stage-5-payment-and-cap.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **0 Critical, 2 High,
4 Medium, 2 Low** (enhanced; originally 0 Critical, 1 High, 3 Medium, 2 Low).

## Verification

See [verification.md](verification.md).
