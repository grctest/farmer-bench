# Stage 5 — Default memory

## Scope

`recordDefaultReputation` remembers a default across seasons and cannot be cleared by a caller.

## Evidence matrix

| Gate | Result | Evidence (current source) | Evidence class |
|---|---|---|---|
| Exposed | Pass | No tool writes a default directly; defaults are consequences of other tools: a missed term loan is settled in the Night loans pass (`finance.ts:690-745`) or by a covenant default (`lender.ts:1346`), and a forward buyer default is handled in `settleDueForwardContracts` (`marketing-contracts.ts:1179`). The only caller-facing remedy is `appeal_contract_default` (`market-channels.ts:298`). | source-verified |
| Reachable | **Partial** | Credit/loan defaults are reachable: `recordLoanDefaultConsequences` (`credit.ts:684`) → `recordDefaultReputation` is called by `finance.ts:730` (term loan default) and `lender.ts:1346` (covenant default). **Buyer default is not reachable**: `settleDueForwardContracts` gates `buyerDefaults` on the `buyer_default:<contractId>` marker (`marketing-contracts.ts:1002-1004`), but no source writes that marker (`rg "buyer_default:"` finds only reads/helpers) — consistent with `lat.md/marketing-channels.md`'s statement that buyer nonpayment is not yet a reachable event. | source-verified |
| Executed | Pass | `recordDefaultReputation` (`reputation.ts:262-275`) subtracts 25 (30 if `lostCents > 100_000`) through `adjustReputation`, which increments `defaults` when the reason contains `default` (`reputation.ts:222`). | source-verified |
| Effective | Pass | The hit lowers the counterparty score (and therefore its price/terms multipliers); the lender key is also read by underwriting (`credits` rating event `applyCreditRatingEvent` in `credit.ts`); a credit default also enforces the rating band. | source-verified |
| Observable / recoverable | Partial | `get_reputation` and the observation tail publish `defaults`, `score`, `band`, `lastReason`; `regulatorStandingView` is published for the regulator. For the lender, there is a small bounded positive writer on a full operating-line payoff (`finance.ts:420`, +3 once per crop year). There is **no** appeal/remediation for a `lender` default (the `appeal_contract_default` tool rejects buyers not on `blacklistedBuyers`), and a `buyer` default is unreachable (above). | source-verified |
| Settled / durable | Pass | `reputation` is part of `FarmState`; `assertReputation` bounds it; `assertStandingReloadRoundTrip` verifies it survives snapshot write/parse. Defaults persist across ticks within a run. There is no reset code in the tick or year-rollover path found (`dispatcher.ts:1469-1490` advances `yearIndex` without clearing reputation). | source-verified |
| Repeatable (second season) | **Fail** | Every published scenario is ≤ 365 days (`scenario-library.ts`; all full-year entries are 365) and a fresh run rebuilds neutral standing via `buildStartingState` (`scenario.ts:805`). No carryover path reads a prior season's reputation — see REP-06. | source-verified |

## Caller-clearing audit

- `restoreDefaultReputation` (`marketing-contracts.ts:224-250`) is the only helper that reduces `defaults` or restores a default hit. Its only caller is `appeal_contract_default` (`market-channels.ts:450`).
- `appeal_contract_default` requires: buyer present in persisted `blacklistedBuyers` (`:317-324`), `appealEvidenceSatisfied` against persisted default/`safety_inspection`/force-majeure records (`marketing-contracts.ts:180-218`), a 25,000c filing fee, and a seeded draw (`granted = draw < 0.5`). It cannot be invoked with a fabricated evidence label (no persisted record → `APPEAL_DENIED`), and the caller cannot set score or defaults directly.
- `clearReputationViolations` in the granted path only clears the buyer's `violations` count; it does not let a caller set an arbitrary score.
- Therefore the "cannot be cleared by a caller" requirement holds for defaults that are actually recorded; the limitation is that a score-band block (not a recorded default) has no remedy (REP-02) and a lender default has no appeal tool.

## Notes on the buyer-default branch

- `settleDueForwardContracts` (`marketing-contracts.ts:1006-1185`) implements the full buyer-default cascade (haircut, blacklist add, `counterpartyStanding -25`, `recordDefaultReputation`, loss notice, collection booking). It is **dead code today** because nothing writes `buyer_default:<contractId>`; `deferred_pay` contracts only settle as paid.
- This is a committed-artifact gap against the design doc `lat.md/marketing-channels.md#Forward contracts and collections` ("no current public workflow writes that marker"), not a regression.
- Consequence for this strategy: the buyer-standing blacklist recovery loop is only reachable through an unreachable default path or through the band blacklist, which reinforces REP-02.

## Status

- Evidence class: `source-verified` only; no `runtime-probed` claim.
- Outcome: **Durable within a run; buyer-default cascade unreachable; no multi-season carryover**.

## Findings referenced

- REP-02 — band blacklist has no remediation (stage 4)
- REP-06 — no second-season persisted-standing start
- (Observation) buyer-default marker has no writer; the buyer-default cascade does not fire in a live season

