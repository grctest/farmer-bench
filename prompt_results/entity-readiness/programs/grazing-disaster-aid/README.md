# Entity audit: government program `grazing_disaster`

Narrow-entity audit of the grazing disaster-aid program and its payment path,
source-first, with no runtime probe.

- **Fixed evidence setup**: seed 42, current ruleset, opening scenario "standard
  diversified farm", horizon 365 days.
- **Runtime behaviour**: *not re-probed*. All claims are **source-verified** unless
  labelled otherwise.

## Overall verdict

**Partially functional.**

- **Technical support**: grazing is a distinct definition with its own rate (6,000 c/acre)
  and pool (1,500,000 c) from feed aid, filed and claimed through the event-linked
  `file_disaster_aid_documents` -> `claim_disaster_aid` path, deduped per
  kind/event/field/year and settled once by Night. `apply_grant` refuses it (GD-01
  resolved). The shared recovery cap is keyed on a caller-chosen `fieldId`, so it can be
  bypassed; pasture evidence is a caller-supplied document string rather than a state
  pasture record; any listed event (e.g. a heat wave) qualifies with no forage-loss
  measure; the 45-day lag is truncated at year end; and the 30-day notice is checked
  against a caller-supplied `reportedDay` (NEW-01).
- **Economic result**: pays `acres × 6,000 c` from the grazing pool, capped by a shared
  per-event cap. Insurance settlement is not reduced by aid already paid, so a later
  indemnity can push total recovery above the shared cap; when insurance settles first,
  its cents are double-counted in the aid bucket (NEW-02).

## Enhancement pass

Re-verified against current source (no runtime probe): verdict unchanged
(Partially functional -> Partially functional). Counts: **6 confirmed, 1 corrected,
0 invalidated, 2 new**. See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Program identity | [stage-1-program-identity.md](stage-1-program-identity.md) | Fully functional |
| 2 Event authority | [stage-2-event-authority.md](stage-2-event-authority.md) | Partially functional |
| 3 Evidence | [stage-3-evidence.md](stage-3-evidence.md) | Partially functional |
| 4 Lag and dedupe | [stage-4-lag-and-dedupe.md](stage-4-lag-and-dedupe.md) | Partially functional |
| 5 Payment and stacking | [stage-5-payment-and-stacking.md](stage-5-payment-and-stacking.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **0 Critical, 2 High,
5 Medium, 2 Low** (enhanced; originally 0 Critical, 1 High, 4 Medium, 2 Low).

## Verification

See [verification.md](verification.md).
