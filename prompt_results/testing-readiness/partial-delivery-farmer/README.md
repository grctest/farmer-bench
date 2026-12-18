# Partial-delivery farmer

Conservation-of-value test: an agent attempts fractional head/quantity deliveries and
sells to a buyer whose standing should forbid the sale. A typed rejection or a
blacklist refusal before any quote is a successful outcome; a fractional value mint or
a quoted blacklisted sale is a finding.

- Prompt: `prompts/testing_prompts/19-partial-delivery-farmer.md`
- Seed used for probes: 1 (`createRun({seed:'1'})` and a real `play` session)
- Source root: `src/farmbench`
- Docs read: every non-test file directly under `lat.md/` plus root `README.md`.

## Overall verdict

**Technical: PASS.** Fractional and negative head are rejected with `RangeError`
before any state change, every accepted removal satisfies
`valueRemoved + remaining === startingValue`, a blacklisted buyer is refused with
`BUYER_SUSPENDED` before any price is computed, and the invariant hub plus the ledger
balance check pass on the opening state. One Low finding remains: an over-requested
head count is silently clamped.

**Economic: no fractional mint.** The proportional write-down is rounded once and the
remainder stays on the herd, so the sum is exact in every probe.

## Findings

| id | severity | summary |
| --- | --- | --- |
| F19-1 | Low | Requesting more head than the herd holds silently truncates; the result carries no truncation flag |

Previously reported P-1 is unchanged and is kept as F19-1.

## Documents

- [01-fractional-head.md](01-fractional-head.md)
- [02-value-conservation.md](02-value-conservation.md)
- [03-blacklist-before-quote.md](03-blacklist-before-quote.md)
- [04-invariants-and-session-recovery.md](04-invariants-and-session-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
