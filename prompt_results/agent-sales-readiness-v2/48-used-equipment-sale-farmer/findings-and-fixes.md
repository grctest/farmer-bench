# Findings and fixes — used-equipment-sale farmer

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## F-01 — LOW: no dispatcher tool named `sellMachine`
The prompt cites `sellMachine` as a dispatcher route; source shows the tool is `sell_machine` (`registry/machinery.ts:1493`) and `sellMachine` is an engine helper (`equipment-acquisition.ts:83`) invoked at `registry/machinery.ts:1601` with `cashAlreadyPosted:true`. **Fix:** update docs/probes to call `sell_machine`.

## F-02 — LOW: direct sale uses auction settlement maths
`sell_machine` nets 3% commission plus flat transport through `auctionSettlement` (`registry/machinery.ts:1543-1545`), so the cash received is below `quoteCents` even without an auction. **Fix:** state this in the tool description or expose a direct-sale settlement variant.

## F-03 — INFO: no runtime probe
`[RP]` Not executed; see Verification boundary. All findings `[SV]`.

## Verified working (not findings)
Condition helpers feed the quote; `resaleValueCents` is live and NAV-counted; `MACHINE_IN_USE` blocks; caller price not accepted; gain/loss posted; machine removed.
