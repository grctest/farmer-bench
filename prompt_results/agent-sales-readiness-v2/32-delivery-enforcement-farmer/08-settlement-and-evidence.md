# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** When enforcement is active, freight, handling and queue costs are posted to cash at the elevator settlement and the delivery booking feeds the miss/standing machinery (`market-system.ts:1016-1075`), so the seam is economically real.
- **source-verified** The DELIVERY_REQUIRED/DEFERRED refusals leave state unchanged, so the seam can never mint cash by itself.
- **committed-artifact** `lat.md/marketing-channels.md#Elevator and freight` and `lat.md/finance.md#Final finance parity pass` document the delivery and standing paths.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the split-authority finding is source-verified, not observed in a live dispatcher call.
- **source-verified** In the default run the seam is bypassed at `sell_spot`, so a season would show direct-sale economics despite the run-level mandate.

Verdict: real when enforced, but the default path does not enforce, so the mechanic is inconsistent rather than cosmetic.
