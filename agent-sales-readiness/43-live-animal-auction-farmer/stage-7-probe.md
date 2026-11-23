# Stage 7 — Probe

Two seed-1 dispatcher arms were run against `/workspace/.tools/bun` with an isolated data dir. Both ran successfully (the brief's anticipated EIO did not occur for this binary), and the real outputs below are the primary evidence for stages 3–6. The reserve-met arm shows deductions reaching cash; the forced-below-reserve arm disproves the possibility of an unsold outcome and confirms the ignored-argument behaviour.

## What works

- **Arm A — reserve met (seed 1).** `createRun({seed:'1'}) → createSession → invokeTool('manage_livestock', {action:'auction', herdId:'H-001', headCount:1})` returned exactly: `{"code":"OK","data":{"herdId":"H-001","sold":true,"head":1,"winningBidCentsPerHead":526,"buyerId":"buyer-b","grossCents":526,"commissionCents":11,"shrinkCents":13,"netCents":341,"reason":"OK","transportScore":75,"feeSchedule":{"commissionBps":200,"yardageCentsPerHead":150,"note":"standard ring fees: base commission plus yardage"},"appliedFees":{"commissionCents":11,"shrinkCents":13,"yardageCents":150}}}`. This verifies the live route, bid ladder, fee application and result data.
- **Arm B — forced below reserve (seed 1).** Same session setup with `{..., reserveCentsPerHead:1000000000, commissionBps:0, yardageCentsPerHead:0, shrinkPct:0, bidSpreadFraction:0}` returned `code:'OK'`, `sold:true`, `netCents:307`, `winningBidCentsPerHead:489`, `buyerId:'buyer-a'`, `cashBefore:10000000 → cashAfter:10000307`, `headBefore:60 → headAfter:59`, and `ignoredArgs:['bidSpreadFraction','reserveCentsPerHead','commissionBps','yardageCentsPerHead','shrinkPct']`. This proves caller economics are rejected, cash/herd really move, and the sale cannot be blocked by reserve.
- The two arms differ only in desired reserve/spread; both settled successfully. Comparing `netCents` 341 vs 307 with `winningBid` 526 vs 489 also confirms that the "ignored" `bidSpreadFraction` changed the ladder: a lower spread flattens bids toward `base ≈ 489`, so `ignoredArgs` is not truthful (Stage 3, F-03). [[lat.md/simulation#Determinism]]

## What is broken or missing for an AI agent

- **The probe cannot demonstrate the persona's second half.** There is no argument combination under seed 1 (or any seed, by the Stage 5 bounds argument) that yields `AUCTION_UNSOLD`; the probe's most important negative result is that reserve failure is untestable through the public tool (F-01).
- **Probe surface is ad hoc.** No committed dispatcher scenario or driver runs an auction pair and asserts cash/herd/loss deltas; the evidence here is a one-off inline probe, so it cannot be replayed by CI or by the agent. [[lat.md/validity-evidence#Archive and drift comparison]]
- **Cash is observed but NAV is not directly probed.** Cash is a NAV bucket (`src/farmbench/engine/scoring.ts:420-460`), so +307¢ flows to holding NAV by construction, but no probe printed `navSnapshot`/`computeNav` before and after the auction; the claim "reaches NAV" is source-derived, not probe-measured (Stage 8).
- **Runtime environment caveat.** The shared 9p mount remains flaky and other binaries (`node_modules/.bin/bun`) may still EIO; these results are tied to `/workspace/.tools/bun` and an isolated `FARMBENCH_DATA_DIR`, as recorded in F-11.

## How to fix

1. Commit a seeded `auction_reserve` driver/scenario that runs both arms through `invokeTool`, asserts cash, herd, ledger and NAV deltas for the sold arm, and asserts an unsold ledger loss for the below-reserve arm once F-01/F-02 land.
2. Add a tool-level integration test mirroring the two probes, including an assertion that `ignoredArgs` lists only truly discarded keys.
3. Pin the probe command and binary in `scripts/` (or a docs reference) so runtime evidence is reproducible rather than dependent on which bun binary happens to be readable.

## Evidence

Real seed-1 probe outputs recorded verbatim above; command shape: `FARMBENCH_DATA_DIR=/tmp/opencode/farmbench-probe-data /workspace/.tools/bun -e "import {createRun} ... invokeTool(session,'manage_livestock',{action:'auction',...})"`, workdir `/workspace/farmer-bench`. Source predicates exercised: `src/farmbench/runner/dispatcher.ts#invokeTool:803-825`, `src/farmbench/tools/livestock/registry-livestock-depth.ts:204-411`. No live model provider was invoked.
