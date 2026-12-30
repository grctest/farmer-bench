# Settlement truth

## Scope

The contract payable must be recomputed from breach, delivery and grade state.
Sources: `lat.md/livestock.md#Pollination booking-fee fallback`,
`lat.md/enterprise-economics.md#Apiary quality`,
`src/farmbench/engine/bees.ts` settlement block,
`src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`,
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## What the docs say

- On the contract's `endDay` night the apiary tick settles accepted contracts
  once, deriving `fulfilledColonies` from live, field-seamed, flowering-overlap
  colonies and `feeFactor` from
  `(1 − fallout.feeDockShare) × forageScale × coverage × settlementRiskFactor`.
- Internal (own-field) contracts post no cash; rent-out contracts post
  `max(0, settlementCents − depositAppliedCents)`.
- `assertApiaryContracts` recomputes the expected settlement from
  `settlementKind`, `fulfilledColonies` and `feeFactor` and rejects a mismatch
  (`expectedSettlement !== contract.settlementCents`).
- Honey grade applies through `settledLotPriceCents` / `gradeMultiplier`; a
  caller grade cannot upgrade a persisted downgrade
  (`honeyStateGrade` takes the worst of lot and hive state).

## Runtime probe (seed `1`)

| Observation | Value |
|---|---|
| Full delivery, no spray, stand flowering | `settlementCents 725700`, `settlementKind:'delivery'`, `feeFactor 1` |
| Full delivery, spray, stand flowering | `settlementCents 544275`, `feeFactor 0.75`, `beekeeperFeeDockShare 0.25` |
| Full delivery, spray, stand past flowering | `settlementCents 725700`, `feeFactor 1`, `beekeeperFeeDockShare 0` |
| Zero delivery | `settlementKind:'booking'`, `settlementCents 1814` |
| Re-run settlement on already settled state | ledger postings 1 → 1, cash unchanged (once-key) |
| Tamper `settlementCents` by +1 and run invariants | throws `settled pollination contract ... has invalid settlement` |
| Honey sale A/B/C/processing | 500 / 450 / 360 / 200 cents per lb |

## Verdict

**Mostly pass, with F-01.** The settlement is not a caller-supplied figure:
the amount is derived, once-keyed, re-derived by the invariant, and the honey
grade discount survives into settlement. However the breach dimension of the
recompute is fed the wrong flag: `bloomSpray` is recomputed from the stand's
stage at settlement night rather than from the persisted window evidence, so the
"breach" term collapses to 0 in the normal window-end settlement (see
[01-bloom-breach.md](01-bloom-breach.md), F-01).
