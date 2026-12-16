# Stage 4 - Timeliness and dedupe

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `insurance-engine.ts#rmaClaimTimeliness` caller (`:1091`), `#cropClaimReadiness` (1128), `src/farmbench/engine/finance/insurance-night.ts:260-340`, `#coverageVoidForFilings` (1176).

## What works

- The claim must be reported inside the notice window (`claimNoticeMet`), have complete documents and a passed adjuster hold before settlement (`cropClaimReadiness`), and the policy must cover the loss day.
- A coverage-voided filing (acreage report or sales closing) withholds the indemnity with a notice.
- Insured acres above planted acres are caught as fraud and the indemnity is denied.
- The policy's `settledYear` stamp closes the claim, so one indemnity is earned per year across a multi-day loss; a repeated Night pass pays nothing.

## What is broken

The adjuster hold is a day count (`adjusterHoldUntilDay`) with no independent loss inspection, so it verifies time, not loss evidence.

## Fix

Derive the hold from a recorded adjuster finding (or a scouting/verification outcome) rather than only a deadline.
