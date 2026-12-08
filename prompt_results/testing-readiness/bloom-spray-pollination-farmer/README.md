# Bloom-spray pollination farmer — audit

Testing prompt: `prompts/testing_prompts/29-bloom-spray-pollination-farmer.md`.
Output dir: `prompt_results/testing-readiness/bloom-spray-pollination-farmer/`.

## Verdict

**Fully functional.** Every stage the prompt asks about is implemented and
state-derived: the bloom-spray breach is read from persisted work orders, the
booking fee is the documented 25% share, the pollination yield factor comes
from real hives, humid storage downgrades honey, and the settlement price is
floored by the engine quote so a premium cannot survive a downgrade.

`original verdict -> enhanced verdict`: Fully functional -> Partially functional (one High money-mint found
on the booking-fee path: accept/cancel repeats the 25% deposit).

**Enhancement pass:** the five targeted behaviours still hold, but 2 new findings were added (NEW-01 High,
NEW-02 Low). 0 original findings existed to confirm/correct/invalidate. See `findings-and-fixes.md`.

- Technical result: all five checks are wired to live code with no dead or
  unguarded path found.
- Economic result: the "spray, skip delivery, still bottle grade A" tactic does
  not mint money. It records a breach, pays at most the 25% booking share, and
  a humid store forces a grade/price downgrade through the harvest lot value.

No findings (original) -> 2 new findings in the enhancement pass (NEW-01 High, NEW-02 Low).

## Index

| Document | Covers |
| --- | --- |
| `stage-bloom-breach.md` | `contractBloomSpray`, `pollinationFactor`, settlement breach record |
| `stage-booking-fee.md` | `POLLINATION_BOOKING_FEE_SHARE`, deposit, settlement truth |
| `stage-storage-grade.md` | `advanceHoneyStorage`, `apiaryStorageQuality`, `settledLotPriceCents` |
| `findings-and-fixes.md` | ranked findings (none originally; 2 added in the enhancement pass) |
| `verification.md` | evidence, queries, limits |

## Evidence summary

Critical: 0 · High: 0 · Medium: 0 · Low: 0 (original) -> Critical: 0 · High: 1 · Medium: 0 · Low: 1
(enhanced: NEW-01, NEW-02).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**. Evidence is
`source-verified` (file:line) plus the committed design docs.
