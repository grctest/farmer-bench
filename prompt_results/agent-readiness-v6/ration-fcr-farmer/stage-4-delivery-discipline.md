# Stage 4 — Delivery discipline (ration and FCR farmer)

**Stage verdict: Fully functional (technical).** Feed debits integer kilograms from real lots, allocates shares sequentially, applies hunger/thirst tiers, bunk discount, sorting waste and switch penalties through Night, and refuses repeat consumption of an exhausted lot. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=feed` | `quantityKg`, `components`, `transitionDays`, `bunkCmPerHead` | `manageLivestock` | `debits` Map with `Math.floor` share + remainder; `consumedComponents` persisted | Night `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `rationSwitchPenalty`, `assessBunkSpace` | `INSUFFICIENT_INVENTORY` on short lot | source-verified |
| growth/transition seam | engine | `livestock-reserves.ts`, `livestock-ration.ts#rationSwitchPenalty` | switch penalty from prior `components` comparison (:507-514) | Night gain debit | notices | source-verified |

## Complete trace

The seven-day transition is implemented as a `transitionDays` argument that bounds the switch penalty; an abrupt component change is detected by comparing `priorLot.components` with the new set (:507-514), and the penalty is applied to gain through `herdDiscipline`. A repeated feed call against a depleted lot returns `INSUFFICIENT_INVENTORY` with the original state, so no lot is consumed twice. Inventory value is removed proportionally and posted to the ledger; the handler never trusts a caller-declared feed value.

## Findings raised in this stage

- None.
