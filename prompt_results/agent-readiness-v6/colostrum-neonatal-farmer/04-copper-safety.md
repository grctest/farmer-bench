# Stage 4 — Copper safety

Verdict: **Partially functional** (source-verified). Sheep × cattle
`mineral-mix` poisoning is dose-modelled with deaths, health loss, per-head or
group withdrawal (28 days), and a vet bill on the handler path; the Nightly
feed path applies the same biology with **no vet-bill posting** and **no death
movement**, and the observation copper alert can dose-size the wrong bag
(stage 1).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=minerals` with `mineral-mix` lot to sheep | as stage 3 | `mineralsFollowup` poisoning branch | lot consumed; `applyCopperPoisoning`: deaths, health−, value pro-rata, individual stamps or group treatment | Nightly re-dose guard (below) | individuals `diseaseId:copper_toxicity`, `withdrawalUntil*`; or group `treatments[]`; `copperAttributionCapped` | result outcomeTag/severity/deaths/vetCost/withdrawal; `COPPER_RISK` alerts | vet fee `5000 + 750×head` debit veterinary/credit cash when >0 | `followups:689-778`; `engine/livestock-nutrition.ts:528-604,758-882` | Partial |
| Nightly feed-lot dose | engine internal | `applyNightlyCopperDose` | same biology, stamped once per (lot,year,day) via `copperDoseStamps` (≤16) | `advanceHerdForTick` Night, after birth bookkeeping | same + `copperDoseStamps` | feed-hazard notice via tick hazard path | **none** (comment claims handler already billed) | `livestock-tick.ts:1874-1888`; `livestock-nutrition.ts:909-961` | Partial — CN-G3a |
| `assess_copper_risk` read + `assess_mineral_status` | w3 reads + followup aliases | `assessCopperRisk` dry run | none | n/a | — | band/severity/recommended `sheep-mineral` | none | `livestock-nutrition.ts:645-666`; `tools/registry/w3-read-tools.ts:539-571` | Pass (CN-C confirmed) |
| Sale gate on withdrawal | shared gate | `livestockSaleGate` / `checkLivestockSaleAllowed` | refusal, no mutation | n/a | treatments / per-head withdrawalUntil | `WITHDRAWAL_ACTIVE` / mixed-withdrawal codes, blocking id | zero payable on refusal paths | `engine/livestock-health.ts:199-243`; `engine/food-safety.ts#matchingWithdrawalActive` (lat-verified); `engine/livestock-sale-gate.ts` | Pass (source) |

## Trace

- Assessment (`assessCopperPoisoning:547-604`): only sheep + copper-bearing
  product whose `speciesScope` excludes sheep poisons; dose
  `mg/head = kg×mg/kg/head` vs `COPPER_TOXIC_MG_PER_HEAD=50`; severity→health
  penalty 6+22×sev, deaths `floor(head×sev×0.2)`, vet
  `5000+750×head`, withdrawal `28d = 112 ticks`. `sheep-mineral` (copper-free,
  scope includes sheep) and all non-sheep return clean — species/product gate ✓.
- Application (`applyCopperPoisoning:758-882`): individuals present → stamp
  ≤`COPPER_DOSING_PER_HEAD_CAP=100` sorted ids, infected share 0.5×sev, dead
  stamped `status:dead` (head/value removed pro-rata); no group treatment, so
  gates report all-dosed vs mixed withdrawal. No individuals → group
  `recordTreatment` (`copper-<kg>kg` suffix) blocks whole-herd sale.
  `attributionCapped` disclosure for flocks >100 (722-742).
- **Handler vs Night settlement split (CN-G3a, Medium):** handler branch posts
  the vet fee and syncs `finance.cashCents` from ledger (followups:703-737).
  Night path comment (`livestock-tick.ts:1874-1877`) asserts “the minerals
  handler already bills the visit” — false when the dose arrives via the feed
  lot without a same-episode handler dose: `applyNightlyCopperDose` returns
  herd only, tick ledger untouched. Deaths occur unbilled.
- **No death movement (CN-G3b, Medium, cross-ref 69 DS-G):** neither path
  appends a `kind:'death'` movement for copper deaths (handler patches herd
  directly, followups:723-724; nightly returns herd). Disposal clocks keyed
  on death movements (`staleDisposalClock`, 69 audit) never see copper
  carcasses; dead individuals are sale-blocked (`DEADSTOCK_NOT_SALEABLE`),
  but undisposed copper deaths attract no disposal compounding.
- Withdrawal persistence: per-head `withdrawalUntilYearIndex/Day` (28d) or
  group treatment ticks; `matchingWithdrawalActive` extends to matching
  species at food-safety gate (lat `compliance-trade#Food safety`). Invariant
  bounds dose stamps at 16 (`MAX_COPPER_DOSE_STAMPS:113`).

## Gates

Exposed ✓. Reachable ✓ (wrong bag is reachable by design — poisoned, not
refused). Executed ✓. Effective ✓ (health/deaths/withdrawal). Observable:
Partial (stage-1 alert bag assumption). Settled: Partial (CN-G3a).
Repeatable ✓ (dose stamp prevents same-day double-dose; next-day re-dose
possible while lot persists).
