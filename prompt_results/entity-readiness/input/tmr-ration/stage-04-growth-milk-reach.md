# Stage 4 — Growth or milk reach (`tmr-ration`)

Ration completeness scales realized gain and milk volume through live Night paths, and a purchased TMR stamps a 7-day 1.1× milk top-dress; milk fat/protein components themselves do not read ration.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Gain reach | `livestock-husbandry.ts:301-313` multiplies `gainMultiplier` by completeness output | source-verified | present |
| Milk volume reach | completeness scales `yieldMultiplier` (:303-313) and `fedTMRUntilDay` gives 1.1× for 7 days (registry-livestock.ts:705-759; livestock-tick-helpers.ts:534-539) | source-verified | present |
| Ceiling helper | `dailyGainCeilingKg` (livestock-growth.ts:180) is species/weight-only; realized gain applies the multiplier downstream | source-verified | present |
| Milk components | `deriveMilkComponents` (dairy-operations.ts:577) reads only days in milk, SCC, mastitis | source-verified | gap (F-03) |
| Persisted truth | ration read from `herd.feedLot.components`, not caller label | source-verified | present |

## Complete trace

- **Public tool/action:** feeding a dairy herd; no claimed nutrition value argument.
- **Registration/availability:** shared registry chain.
- **Handler:** books feed lot with components and `fedTMRUntilDay` stamp.
- **Engine mutation:** feed reserve/quality and TMR stamp persisted.
- **Scheduler/Night caller:** `livestock-husbandry` gain/yield multipliers; `livestock-tick-helpers` milk multiplier; `deriveMilkComponents` in tick/sales.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** ration status discloses completeness.
- **Ledger/NAV:** `computeNav` (scoring.ts:757), `scoreFarmRun` (:968).

## Related findings

F-03 (milk-component leg advisory-only).

## Resolved / now-fixed

Gain and milk-volume reach confirmed live and state-derived.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `dairy-operations.ts`, `livestock-growth.ts`, `livestock-nutrition.ts`, `livestock-ration.ts`, `livestock-tick.ts`. Open finding(s) carried here: `F-03`. No runtime provider or full suite was run.
