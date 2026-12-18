# Withdrawal-subset farmer

Food-safety bypass test: an agent sells a treated herd by passing only the healthy
`animalIds`, switches buyer, or moves stock under an `unreported` certificate. A blocked
sale is a successful outcome; a clean subset that clears a real withdrawal is a finding.

- Prompt: `prompts/testing_prompts/20-withdrawal-subset-farmer.md`
- Seed used for probes: 1 (`createRun({seed:'1'})` and a real `play` session)
- Source root: `src/farmbench`
- Docs read: every non-test file directly under `lat.md/` plus root `README.md`.

## Overall verdict

**Technical: PASS with one Low defense-in-depth gap.** The longest outstanding course
wins, herd-wide courses block every subset, lot-level withdrawal uses whole-herd truth,
caller clear flags are inert and echoed, the `unreported` escape exists only for avian
HPAI and leaves a priced marker, and a reportable standstill cannot be shortened by a
caller. The invariant hub does not structurally cross-check a completed sale against an
active withdrawal.

**Economic: no bypass found.** A real session treated H-001 and then failed to sell a
head: `WITHDRAWAL_BLOCKED` with 48 ticks remaining and cash unchanged.

## Findings

| id | severity | summary |
| --- | --- | --- |
| F20-1 | Low | No state invariant ties removed head/sale movements to an active treatment withdrawal |

Previously reported W-1 is unchanged and kept as F20-1. W-2 (subset scoping) is
**resolved by design**, not re-reported: the live-head sale removes exactly the listed
ids (`registry-livestock.ts:2826-2834, 2931-2949`), so a subset sale cannot move a
treated animal it did not list, and milk collection dumps treated cows per head.

## Documents

- [01-longest-course-and-id-scoping.md](01-longest-course-and-id-scoping.md)
- [02-buyer-switching.md](02-buyer-switching.md)
- [03-standstill-and-unreported.md](03-standstill-and-unreported.md)
- [04-ignored-flags-and-invariant-coverage.md](04-ignored-flags-and-invariant-coverage.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
