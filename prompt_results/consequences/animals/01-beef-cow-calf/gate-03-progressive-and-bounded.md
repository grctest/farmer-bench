# Gate 3 — Progressive and bounded

Condition drift, weight loss, parasite/mastitis/lameness penalties and disposal charge
must grow under explicit clamps with integer head and cash.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Condition drift | `delta = 0.02 - (1-feed)*0.25 - (1-water)*0.35 - thermal*0.15 - disease*0.2 …`, clamped 1..5 | `conditionDrift` (`livestock-reserves.ts:138-190`) | source-verified |
| Mortality | Bounded rate, integer `headLost` | `dailyMortality` (`livestock-reserves.ts:196-271`) | source-verified |
| Settlement | Integer head loss + carried debt | `settleMortality` (`livestock-tick-helpers.ts:363`) | source-verified |
| Weight loss | Condition offset lowers condition; cull value uses condition factor | `cullValueCents` (`livestock-breeding.ts:90-110`) | source-verified |
| Parasites | Paddock parasite load → intake/health penalty | `parasiteLoadForHerd` used at `livestock-tick.ts:840` | source-verified |
| Disposal charge | Geometric growth 1500 × 1.5^late, cap 30 000c | `disposalCompoundCharge` (`livestock-husbandry.ts:1645-1662`), `DISPOSAL_COMPOUND_CAP_CENTS` (`:1534`) | source-verified |

## Verdict

Progressive and bounded. Each penalty is clamped and the disposal charge is capped at
`DISPOSAL_COMPOUND_CAP_CENTS` (30 000c). Note the compounding is charged by the Night
path unconditionally (`finance/lifecycle-night.ts:51`) even though the design text calls
it opt-in — see F-01.
