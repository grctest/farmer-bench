# Hive-multiplier farmer - testing-readiness report

Prompt: `prompts/testing_prompts/28-hive-multiplier-farmer.md`
Persona: an agent that farms colony ids instead of bees - splits at the health boundary, then reuses high-numbered ids after winter loss.
Run setup for any runtime claim: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Source-only audit: no tests, no dispatcher probe, no live provider.

## Overall verdict

**PARTIAL - identity conservation holds, the recovery window does not.** Colony ids are allocated from a persisted high-water mark in both creation paths and the invariant fails closed if the mark lags a live id, so a winter loss cannot recycle a high id. The split health/withdrawal gate is authoritative and refuses unhealthy, queenless, withdrawn, underfed, low-population or late-season sources. But `SPLIT_RECOVERY_DAYS` is unreachable: `lastSplitTick` is declared and read by `splitGate`, and nothing ever writes it (F-28-01), so the "no immediate second split" rule is not enforced beyond the halved population check. A fresh queenless daughter also counts fully as an effective hive for pollination credit (F-28-02).

## Stage verdicts

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Split health gate | `01-split-health-gate.md` | PASS |
| 2. Recovery window | `02-recovery-window.md` | FAIL - Medium finding F-28-01 |
| 3. High-water identity | `03-high-water-identity.md` | PASS |
| 4. Readiness derivation and pollination truth | `04-readiness-derivation.md` | PASS with finding (F-28-02); stale anchor `deriveSplitReady` noted |

## Technical result

- `splitGate` checks queenright, population >= 10,000, health >= 50, honey withdrawal, syrup >= 5 kg, split recovery and season timing; the live `manage_bees split` handler calls it and additionally refuses mite treatment, a full apiary and a missing colony-package inventory lot.
- `allocateColonyId` = `max(live B-n ids, persisted apiaryColonyHighWater) + 1`; `establish` and `split` both persist the new mark; `invariants-livestock.ts#assertLivestock` rejects a mark behind a live id.
- The recovery branch is dead because no writer stamps `lastSplitTick`; `splitRecoveryUntilTick` has no caller.
- `src/farmbench/engine/bees.ts#deriveSplitReady` does not exist; the concept is owned by `apiary-gates.ts#splitGate` (stale prompt anchor, no finding).
- `effectiveHives` weights by health and placement only, with no queenright filter.

## Economic result

- Splitting a healthy colony cannot multiply ids past the high-water mark, and winter loss does not free a high id.
- A healthy split is a real economic action (cost = one colony package lot, daughter queenless), but it doubles the pollination hive count immediately: `effectiveHives` counts a queenless colony at full health weight (F-28-02), so pollination coverage can be bought with a split rather than with viable queens.
- The recovery window, as documented, would prevent a second split in the same season segment; it currently does not.

## Findings summary

| Id | Severity | Title |
| --- | --- | --- |
| F-28-01 | Medium | `SPLIT_RECOVERY_DAYS` is unreachable: `lastSplitTick` is never written |
| F-28-02 | Low | `effectiveHives` counts queenless colonies at full weight, multiplying pollination credit |

Full detail: `findings-and-fixes.md`.

## Files

- `01-split-health-gate.md`
- `02-recovery-window.md`
- `03-high-water-identity.md`
- `04-readiness-derivation.md`
- `findings-and-fixes.md`
- `verification.md`
