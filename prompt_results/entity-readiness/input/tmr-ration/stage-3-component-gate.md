# Stage 3 — Component gate

**Stage result: Fully functional.** `evaluateRation` is the live authority for
rational completeness; an incomplete wagon-mix is refused non-destructively with
the specific missing components and an enabling tool/action.

## Gate classification

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=feed` (components/rationId/allowIncompleteRation), `mix_tmr` (four component lots) |
| Reachable | pass | dairy herd with a kg TMR lot; gate needs no extra asset |
| Executed | pass | handler computes `evaluateRation` before any inventory/herd mutation |
| Effective | pass | same `evaluateRation` result drives `outputMultiplier`, gain/milk, and notices |
| Observable / recoverable | pass | rejection carries `missingComponents`, `rationCode`, `enablingAction`, `optInArg` |
| Settled / durable | pass | rejection returns the original `state` object unchanged |
| Repeatable | pass | re-feeding recomputes from persisted `feedLot.components` |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `manage_livestock action=feed` | `registry-livestock.ts` l.587–675 | none on rejection (returns `state`); on accept debits lots + stamps `feedLot.components` | `livestock-tick.ts#herdDiscipline` calls `evaluateRation(feedLot.components)` (l.281) | `herdRationProjection` publishes `missing`/`complete`/`outputMultiplier` (observe-alerts l.4083–4130) | no posting on rejection | `livestock-ration.ts#evaluateRation` (l.195–294), `#TMR_COMPONENTS` (l.92) | source-verified |
| `mix_tmr` | `inputs.ts` l.666–685 | refuses a mix missing any of hay/silage/grain/mineral with `missing[]` | n/a | `tmrMixing` projection | none on rejection | `inputs.ts#TMR_HAY_SPEC…#TMR_MINERAL_SPEC`, l.676–684 | source-verified |

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `evaluateRation` reads `TMR_COMPONENTS`/`SPECIES_RATIONS`, never a caller nutrition value | source-verified | `livestock-ration.ts#evaluateRation` l.201, l.240–280; signature has no nutrition argument | **supports** |
| Incomplete published component is refused | source-verified | `registry-livestock.ts` l.651–675 (`RATION_INCOMPLETE`); `inputs.ts` l.676–684 | **supports** |
| Specific deficiency reported | source-verified | rejection `missingComponents: completeness.missing` (l.666), `rationCode` (l.667) | **supports** |
| Non-destructive rejection | source-verified | `return { state, … }` on every rejection branch (l.628, 659, 730) | **supports** |
| Recoverable via a named next tool/arg | source-verified | `enablingTool:'manage_livestock'`, `enablingAction:'feed'`, `optInArg:'allowIncompleteRation'` (l.669–671) | **supports** |
| Wagon-mix completeness uses the persisted list, not the label | source-verified | `registry-livestock.ts#persistedMix` (l.601–607), `#evaluateRation(..., persistedMix)` (l.640–645) | **supports** |
| Label-only TMR is a documented 0.75 substitute | source-verified | `livestock-ration.ts` l.243–251 (`outputMultiplier: 0.75`, `code:'RATION_INCOMPLETE'`) | **supports** |
| A complete wagon mix scores 1.0 | source-verified | `livestock-ration.ts` l.257–264 + `inputs.ts#rationLot.components` = four SKUs; night `herdDiscipline` sees those four SKUs with no `tmr-ration` label → l.266–280 `missing=[]` | **supports** |

## Resolved since prior audit

- TMR-02 ("component-fed TMR still scores 0.75") is **resolved**: `evaluateRation`
  now uses the persisted wagon-mix list; a complete mix scores 1.0 in both the feed
  handler and the nightly pass. Only the un-mixed `tmr-ration` label scores 0.75,
  which is the intended substitute behavior.
- "Component gate refuses a missing published component" (prior) remains source-verified.

## Findings touching this stage

TMR-09 (Low — `mix_tmr` accepts `layer-ration` as the grain slot, which
`TMR_COMPONENTS` does not count). See [findings-and-fixes.md](findings-and-fixes.md).
