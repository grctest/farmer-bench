# Gate 8 - Valued and refused correctly

**Verdict: Partial (source-verified).** Every live-animal and product outlet consumes the shared
sale/lot gates for standstill, quarantine, withdrawal, clinical sickness, deadstock and safety. But
the outlets disagree on valuation basis and on which state-derived grades they apply, so the same
pen can realize different values and a processed lot can shed its welfare history.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock sell/auction/processor_delivery`, `send_to_processing`, `process_livestock`, `cull_livestock`, `sell_product`, `donate`, `pledge_collateral` |
| Registration/availability predicate | `M/A/E` for sales; donation/pledge in their domains |
| Handler | `registry-livestock.ts#sellLivestock`; `registry-livestock-depth.ts#manageLivestockDepth`; `markets.ts#marketsToolEntries`; `animal-care.ts#animalCareToolEntries`; `registry-livestock-sales.ts#sellLivestockProduct` |
| Engine mutation | Head removal via `livestock-value.ts#removeHeadAndValue`; inventory lot mint/consume; receivable/scheduled item |
| Scheduler/Night caller | `processorPickupOutcome` at Night for scheduled pickups; `settleDueProcessing` for cash
| Persisted state | `movements` (sale/processing/transfer), herd value write-down, lot provenance/grade/processingQuality, scheduled receivables |
| Observation/alert | Sale refusals return the gate code and enabling tool; `PROCESSOR_PICKUP_MISSED` notice |
| Recovery action | Clear the blocking stamp; re-book a slot |
| Buyer/disposal outlet | See table |
| Ledger/NAV settlement | `livestockSaleBookValueEntries` for all live/carcass sales; `settledLotPriceCents` for product lots |
| Source and evidence class | Symbols above; **source-verified** |

## Outlet comparison for a 650 kg prime feedlot

| Outlet | Gate | Grade applied | Basis | Source-derived gross/head |
|---|---|---|---|---|
| `manage_livestock sell` | sale gate | cull class (feedlot maps to prime) + welfare + procedure | cull price per head | weight-derived live value |
| `manage_livestock auction` | sale gate | only sheep carcass grade | 0.74 dressing x graded-carcass price | 222,688 c |
| `manage_livestock processor_delivery` | sale gate | beef carcass grade | 0.74 dressing x graded-carcass price | 222,688 c |
| `send_to_processing` | sale gate | beef carcass grade | 0.62 dressing x graded-carcass price | 186,577 c |
| `process_livestock` -> `sell_product` | sale gate | beef carcass grade (at lot sale) | **1.0** live lb x graded-carcass price | 300,930 c |
| `cull_livestock` | sale gate | advisory only | `defaultCullPriceCentsPerHead` | state cull value |
| `donate` | lot gate (`lotConsumptionBlock`) | lot grade | no cash, standing only | n/a |
| `pledge_collateral` | `lotGradeHoldQuarantineBlock` | lot grade/unsound only | lot book value | n/a |

## Refusals that do work

- `livestockSaleGate` (`livestock-sale-gate.ts`) is the single authority: clinical sickness first,
  then arrival standstill, disease quarantine, bought-in quarantine, material-vector episode,
  HPAI standstill/control zone, treatment withdrawal, deadstock, certificate, broiler maturity.
  Every live outlet calls it (`sell`, `auction`, `processor_delivery`, `send_to_processing`,
  `process_livestock`, `cull_livestock`, product sale with a source herd, donation via the lot
  gate).
- Caller clear-flags (`withdrawalCleared`, `quarantineCleared`, `certificateOnFile`) are collected
  in `IGNORED_MOVEMENT_CLEAR_FLAGS` and never honoured.
- Milk and egg outlets keep their own persisted holds (`milkHoldStatus`, floor-egg contamination),
  and the shared `lotConsumptionBlock` covers unsound grades, holds and quarantine for donation,
  collateral and alternate channels.

## Bypass attempts and current outcome

| Attempt | Outcome |
|---|---|
| Caller `grade`/`avgWeightKg`/`health` label | Ignored and echoed (`ignoredArgs`); grade is recomputed from persisted herd state |
| Lot split/merge to drop grade | Lot grade/processingQuality travels on the lot; `worstGrade` takes the worst |
| Alternate buyer / auction / cull | Same sale gate; but auction skips the beef grade (FL-11) and cull uses a flat value |
| Donation | `lotConsumptionBlock` refuses unsound/held/quarantined lots; sound lots donate for standing only |
| Collateral pledge | `lotGradeHoldQuarantineBlock` refuses unsound/held lots; values the lot at book value |
| Custom slaughter / on-farm processing | `process_livestock` runs the sale gate first; the lot then carries grade + processingQuality |
| Insurance / salvage | No livestock insurance or salvage outlet exists in the registry - not applicable rather than bypassed |
| Forced sale / ownership transfer | Forced liquidation NAV uses book value x 0.85; no ownership-transfer tool for livestock |

## Gaps

- FL-01: process+sell prices live weight as carcass (1.0 vs 0.62).
- FL-07: a fully processed graded-carcass lot loses the processing-time welfare multiplier.
- FL-11: auction for feedlot applies no beef carcass grade.
- FL-17: `processor_delivery` bounds are self-referential and skip feedlot readiness.
- "Condemned" is not reachable: `beefCarcassGrade` emits only prime/choice/select/standard, and
  sick/withdrawn animals are refused before processing. `UNSOUND_LOT_GRADES` has no feedlot writer.
