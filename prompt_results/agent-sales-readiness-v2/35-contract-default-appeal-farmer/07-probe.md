# Stage 7 — Probe

Question: compare a default run with and without a successful appeal; is any cash or reputation
restored?

## What works

- **source-verified** If a default existed, the appeal would: clear the blacklist entry, raise the counterparty standing by 10 (`market-channels.ts:355-400`), restore 30 reputation points and decrement the default counter (`marketing-contracts.ts:195-225`), and clear the `buyer_default` marker. Cash is not restored: the filing fee is charged and the 50% haircut stays.
- **source-verified** The appeal result reports `standing`, `nextStanding`, `blacklistedBuyers`, `priorReputationViolations`, `evidence` and `reviewDraw` (`market-channels.ts:420-440`).

## What is broken

- **source-verified** The comparison cannot be executed: there is no way to create the default in a run (stage 4), so the with/without-appeal pair is unreachable.
- **source-verified** Even if reached, the only restorable value is reputation/standing; the haircut cash is permanently lost, so the "cash restored" half of the probe would be negative (fee only).

Verdict: reputation restoration is real code; the probe is impossible in a season.
