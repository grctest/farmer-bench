# Path: predation coupling

Scope: whether uncollected carcasses feed predation risk and disease
introduction instead of vanishing. Docs:
`lat.md/livestock-systems.md#Predation and barn hygiene`,
`lat.md/environmental-systems.md#Predation and wildlife environment reads`.

## Carcass count

`uncollectedCarcassCount(herd)` pairs death movements with dispose tasks via
`pairedDisposalClear` (`src/farmbench/engine/predation.ts:195`), so one disposal
task clears one carcass.

## Raid attractance

`predationRisk` (`src/farmbench/engine/predation.ts:423-436`):

- `carcasses` is the chosen disposal method's `predationFactor`
  (`DISPOSAL_METHODS`: render 0.85, compost 0.9, bury 1).
- `attractant = 1 + min(0.5, uncollectedCarcassCount(herd) * 0.1)`
  (`:425`) - up to +50% at five or more carcasses.
- The final probability is
  `min(0.2, risk * (1 - reduction) * carcasses * attractant * hygiene)`
  (`:433-436`), so carcasses amplify rather than vanish.

## Disease introduction

`predationIntroductionMultiplier` (`src/farmbench/engine/predation.ts:1056`):

```
(1 + max(0, 90 - bedding)/300 + pests*0.01 + uncollected*0.02)
  * DISPOSAL_METHODS[method].diseaseFactor
```

rounded to three decimals. It returns `1` when the herd has no predation seam
(`:1058`). The multiplier feeds `advanceHerdDisease` via the single
disease-introduction path documented in `lat.md/livestock-systems.md#Disease
and health`.

## Deaths stay visible to the disposal clock

A predation kill appends a `death` movement (`src/farmbench/engine/predation.ts:968-975`),
so `staleDisposalClock` and `deadStockDisposalGate` see it. A guardian walk
stamp is cleared when the dog herd is emptied (`:976-985`).

## Assessment

- Coupling is intact: carcasses raise both raid probability and the disease
  introduction multiplier, and the disposal method scales both.
- Minor asymmetry (F7, low): raid attractance saturates at 5 carcasses
  (`min(0.5, ...)`, `:425`) while the introduction term grows without bound
  (`uncollected * 0.02`, `:1070`). Both are bounded elsewhere (probability at
  0.2), so this is a calibration note, not a defect.
- Herds without a predation seam get multiplier `1` even if they hold dead
  stock; that is the documented optional-seam behaviour, and the non-predation
  compounding path (`advanceDisposalCompounding`) still prices undisposed
  deaths. Informational.

Runtime behaviour not re-probed.
