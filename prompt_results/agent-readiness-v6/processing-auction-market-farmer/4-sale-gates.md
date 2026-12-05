# 73 Stage 4 — Sale gates (all outlets)

Verdict: **Partially functional** (source-verified). The shared gate is real and wired at every live outlet for standstill/quarantine/withdrawal/certificate/deadstock/clinical-sickness, with three documented-strength exceptions: broiler maturity, extra lot/residue holds on only some outlets, and unscoped outlets cannot use clean-animal subsets.

| Outlet | Gate caller | Extra holds | File:symbol | Verdict |
|---|---|---|---|---|
| `cull_livestock` | `liveHeadSaleGateBlock` → `livestockSaleGate(allowImmatureLiveSale:true, animalIds?)` | lot food-safety on cull-product lots, honey hold | `animal-care.ts:963-969`; `registry-livestock.ts:2502-2569` | Parity for core gates |
| `manage_livestock action=sell` | same block, `animalIds` length-checked | same | `registry-livestock.ts:2673-2686` | Parity |
| `manage_livestock action=auction` | gate `allowImmature:true`, no animal scope | lot hold | `registry-livestock-depth.ts:277-316` | Parity; no subsets |
| `manage_livestock action=processor_delivery` | gate (immature blocked), no animal scope | lot hold + residue test + welfare floor | `registry-livestock-depth.ts:504-582` | Stricter extras |
| `send_to_processing` | gate (immature blocked), no animal scope, species-first herd (PA-01) | delivery acceptance/transport floor; **no** lot/residue hold | `markets.ts:1248-1280,1462-1516` | Core parity; extras differ (PA-04) |
| `process_livestock` | gate with `animalIds` scope | feedlot readiness only | `animal-care.ts:1197-1228` | Parity; subsets allowed |
| `sell_product` (livestock/cull lots) | `livestockProductGateBlock` over lineage herds + lot withdrawal + residue/traceability; scheduled-pickup second gate on first-matching herd | residue, traceability | `registry-livestock-sales.ts:347-407,652-697,1283-1319` | Core parity; PA-01 sibling at `1275-1282` |

Gate trace (source-verified): `livestockSaleGate` (`engine/livestock-sale-gate.ts:405-697`) order is clinical-sick → arrival standstill (`arrivalStandstill`, `livestock-husbandry.ts` ~1394) → quarantine (`herdQuarantined`, `quarantineUntilDay`, material-vector episode/marker) → standstill/control-zone radius → withdrawal (`saleGateForHerd`, `livestock-cohorts.ts:1682-1907`, delegating to `checkLivestockSaleAllowed`/`withdrawalTicksRemaining` in `livestock-health.ts`) → deadstock → certificate (`certificateForHerd`, `livestock-movements.ts:423-462`) → broiler maturity (unless `allowImmatureLiveSale`). Codes/enabling tools: `LIVESTOCK_SALE_GATE_CODES:67-81`, `livestockSaleEnablingTool:117-138` (movement→`action:movement`, standstill/quarantine→`action:standstill_status`, deadstock→`action:depopulate`).

Caller-trusted economics at gates: none found for price/grade/weight — handlers echo and ignore them (e.g. send `1441-1455`, auction `378-384`, depth processor `623-629`). Caller `cullClass/monthsLate` on `sell` can only worsen own price (`registry-livestock.ts:2606-2636`).

Rollback: blocked outlets return gate/pre state with specific codes and `enablingTool` forwarded (handlers above); no head/cash movement precedes the gate except the allowed-path evasion fine inside the gate (`livestock-sale-gate.ts:682-696`, once-keyed `postEvasionFine:326-383`). Recovery codes `NO_DELIVERY_SLOT` (send/depth) and `AUCTION_UNSOLD` return slot/bid data for retry on another day/phase.
