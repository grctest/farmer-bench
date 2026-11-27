# Stage 4: Terms effect

**Auditor question.** Trace reputationTermsMultiplier; do better scores buy better contract terms?

## Design claim

Terms should change a real contract or fee, not just a readout.

## Source-verified evidence

`engine/reputation.ts#reputationTermsMultiplier:112-114` is `0.9 + score/500`. Live consumers: `engine/buyer-standing.ts:114-116` (exposed on every priced buyer), `engine/elevator.ts:1193` (prices a buyer term into the quote), `engine/consultation.ts:524-525` (vet service terms), `engine/marketing-contracts.ts` via `getBuyerStanding` at settlement. Forward floors/basis remain clamped by `FORWARD_TERM_BANDS` (`marketing-channels.md`), so a caller cannot pour an arbitrary term into a contract.

## Runtime / artifact evidence

Pure-helper probe confirmed the curve; no contract with differentiated terms was settled in the seed-1 year.

## Verdict

**WORKS — terms multipliers affect priced lines, with clamping preserved.**

## Fix

None.

