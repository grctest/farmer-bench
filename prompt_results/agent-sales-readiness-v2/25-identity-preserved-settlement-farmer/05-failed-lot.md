# Stage 5 — Failed lot

Does a failed gate actually discount or reject the lot?

## What works

- `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` (`src/farmbench/engine/specialty-contracts.ts`,
  line 342). `failedLotPriceCents(commodity)` = `max(0, round(commodity - 40))` (line 345).
- `identityPreservedSettlementCents({passedSpec:false})` pays
  `quantity × failedLotPriceCents(commodity)` — pure probe: 1,000 bu at 500c → 460,000c
  versus 1,000,000c for a conforming lot (a real 540,000c delta).
- A failed gate blocks settlement: seed-1 dispatcher probe `IP_CORN` returned
  `IDENTITY_GATES_FAILED`, `settlementCents: 0`, `cashDelta: 0`, with the failed gate list
  `["approvedSku","cleanout","offType"]`.
- The one live discounted exit is the canola feed diversion: when a `canola_oil` lot fails
  the gates and the caller passes `diversion: 'feed'`, the handler pays
  `quantity × failedLotPriceCents(marketPrice)` and relabels the grade `feed`
  (markets-specialty.ts lines 1275-1330). Probe:

```
NO DIVERSION: IDENTITY_GATES_FAILED {"failed":["approvedSku","isolation","cleanout","offType"],"settlementCents":0}
FEED DIVERSION: OK {"payableCents":101000,"failedPriceCentsPerBu":1010,"grade":"feed",
                    "failed":["approvedSku","isolation","cleanout","offType"],"cashDelta":101000}
```

100 bu × 1,010c/bu = 101,000c — the 40c/bu discount applied to a 1,050c canola quote.

## What is broken or missing

### 1. The `passedSpec: false` settlement path is unreachable for every other programme (MEDIUM)

`settle_specialty_contract` returns `IDENTITY_GATES_FAILED` **before** it computes
`passedSpec` whenever `gates.allMet` is false, and then sets
`passedSpec = usesPersistedGates && gates?.allMet === true`
(markets-specialty.ts lines 1248-1266 and 1372). So `identityPreservedSettlementCents` is
always called with `passedSpec: true` in the live handler — the `failedLotPriceCents` branch
is dead code except for the special-cased canola diversion.

Therefore a failed ip_corn / ip_soybean / malting lot is **rejected** (0c), not discounted.
The published trap text says "Failed lots are paid commodity price less the published
discount" (`ip_corn` traps, `specialty-contracts.ts` line 690-696) and the docs describe
"a failed lot ... downgraded and priced at commodity less 40 cents". Either behaviour is
defensible for the prompt ("discounted or rejected"), but the two disagree.

### 2. `contaminationDowngrade` is driven by a caller flag, not state (LOW)

In the non-flower branch the settled grade is
`contaminationDowngrade(gradeInput, !flowerLot && input['contaminated'] === true)`
(markets-specialty.ts line 1388-1391). The only live caller of the documented
"contamination downgrade" reads the caller's `contaminated` boolean, not persisted lot
contamination state. It cannot create value (it downgrades), but it is not identity-gated.

### 3. Only `canola_oil` has a failed-lot outlet (LOW)

`diversion: 'feed'` is accepted only when `programmeId === 'canola_oil'`. Every other
failed specialty lot has no lawful discounted exit inside the tool (the agent must sell it
on the spot market instead, at a different tool).

## How to fix

- Decide the intended failed-lot behaviour and make it consistent: either let a failed gate
  pay `failedLotPriceCents` (with the grade relabel and a `failedGates` payload), or keep the
  rejection and correct the published `traps` text and docs.
- Drive `contaminationDowngrade` from persisted contamination state (e.g. the shared
  `lotGradeHoldQuarantineBlock` truth) rather than the caller's `contaminated` flag.
- If the failed-lot discount is meant to apply broadly, let `diversion:'feed'` (or a generic
  `failedOutlet`) work for every programme that accepts a feed/commodity fallback.
