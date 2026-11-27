# Stage 6: Yield and welfare

Do dressing yield and welfare multipliers change the dressed value posted as a receivable?

## Design intent

lat.md/livestock#Dairy and processing and lat.md/events-markets: dressed value derived from yield and welfare.

## Source-verified evidence

- Dressing shares are inline literals: feedlot 62% with `beefCarcassGradeForHerd` multiplier, swine 74%, broiler 72% (`markets.ts:1238-1258`); processor standing multiplier is applied at `:1268-1272,1344-1346`.
- `processorDeliveryAcceptance` supplies `priceMultiplier` from `WELFARE_MINIMUM_STANDARD`-based welfare, and `processorTransportSettlement` supplies `effectiveHead`/`payoutMultiplier` (`markets.ts:1288-1343`).
- The resulting `welfareAdjustedPayoutCents` is the receivable amount (`:1365-1369`) — a real cash effect, but dressing shares are not published constants.

## Verdict

PARTIAL — yields and welfare genuinely change the receivable; yield constants are hard-coded at the call site.

## Finding (LOW)

Dressing yields are magic literals in `send_to_processing`, so they cannot be inspected or calibrated as published band data.

**Evidence:** markets.ts:1238-1258

**Fix:** Move 0.62/0.74/0.72 into a published `PROCESSOR_DRESSING_SHARE` register in `src/farmbench/engine/livestock-processing.ts` and read it from both the tool and the quote path.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
