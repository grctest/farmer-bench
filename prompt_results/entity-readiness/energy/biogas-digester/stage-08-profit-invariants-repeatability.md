# Stage 08 — Profit, invariants and repeatability — biogas digester

Gate classification: **Partially functional (economics unmeasured)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: invariants now cover digesters | `engine/state/invariants-extra.ts:291-315` |
| source-verified: ledger/NAV survive tick | `engine/tick.ts#runTick, engine/scoring.ts#computeNav` |
| source-verified: year stamp enables second cycle | `engine/diversified-enterprises.ts:1012, :1084` |

## Full implementation trace

**Source-derived year-one arithmetic.** Capital −2,000,000¢; flat revenue +1,000,000¢; digestate at 100 head = 1,000 kg × 2¢ = +2,000¢ inventory basis; NAV delta +200,000¢. Cash before operating costs is −1,000,000¢.

**Repeatability.** `lastSettledYearIndex` persists and a new year permits one new settlement and a new integer lot; a second build is refused.

**Durability.** `runTick` calls `assertStateInvariants`; digester records, structure, inventory and ledger survive ticks and the year boundary.

**Economics.** No fixed-seed 365-day dispatcher run was executed; neither generic reference profitability nor one seed establishes digester profitability.

## Conclusion

Technical loop and guards are durable; economics are not established. Partially functional only in the economic sense.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
