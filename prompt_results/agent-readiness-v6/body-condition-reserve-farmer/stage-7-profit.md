# Stage 7: Profit — body-condition and reserve farmer

## Stage verdict

Not verifiable from source (no fixed-seed 365-day persona run), with Medium BC-03 for the missing condition reward at sale.

## Scope

Compare watched, neglected, frozen and under-fed herds through survival, production, cull/sale condition, inventory, cash and NAV.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Reserve costs and condition published | source-verified |
| Reachable | Top-up and sale paths live | source-verified |
| Executed | Survival/condition/winter mutations wired | source-verified |
| Effective | Survival/production settle; cull value ignores condition | source-verified |
| Observable | Status and alerts disclose state | source-verified |
| Settled | `postLedgerEntry`, `scoreFarmRun`, invariants live | source-verified |
| Repeatable | No vigilance lens | source-verified / not re-probed |

## Positive path (proposed, not executed)

A vigilance arm shows a positive survival/NAV delta over a neglect control on a profitable fixed seed.

## Negative / guard path

**BC-03:** a high-condition herd is not paid more at auction, so vigilance is unrewarded. **BC-04:** no counterfactual. Reference baseline is **committed-artifact** only.

## Exact source citations

- src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead
- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun
- docs/reference/scripted-year-baseline.json (committed-artifact)

## Evidence labels

Wiring **source-verified**; economics **not verifiable**; no **runtime-probed** claim.

## Stage-specific findings

- **BC-03 (Medium):** cull value ignores condition.
- **BC-04 (Low):** no counterfactual.
