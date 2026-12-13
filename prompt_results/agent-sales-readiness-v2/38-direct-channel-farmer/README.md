# 38 - Direct-channel farmer audit (agent-sales-readiness-v2)

Audit of the direct / CSA / food-hub sales tech tree for agentic readiness over a
365-day season. Source-only audit: runtime behavior is **not re-probed** (see
`verification.md`). The lens is whether the standing-scaled direct premium, net of
packing labour, is exposed, reachable, observable and really settled.

## Stage documents

| Stage | Document | Headline result |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Channel read works but publishes the headline premium, not the standing-scaled effective premium; no standing/labour in the readout. |
| 2 Premium | `02-premium.md` | Crop sales price through `directSalePriceCents`; livestock direct sales pay a flat headline premium that ignores standing. |
| 3 Capacity | `03-capacity.md` | Daily cap is enforced per `channel:crop:unit` bucket, not per channel - a multi-crop seller can exceed the daily cap. |
| 4 Labour | `04-labour.md` | Labour is a real cash debit on both direct branches; it is not exposed in the channel read. |
| 5 Standing | `05-standing.md` | Standing is written and fed back into the next crop premium, but the direct delivery outcome can never be a miss through `sell_direct`; positive drift is guaranteed. |
| 6 Certification gates | `06-certification-gates.md` | Gate blocks an inactive certification; the gate does not check crop coverage while the premium resolver does. |
| 7 Catalog and tools | `07-catalog-and-tools.md` | `markets.json` loads and `sell_direct`/`get_market_standing`/`get_market_channels` are routed; channel `delivery_slots` are not enforced by `sell_direct`. |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | Cash, inventory and standing mutate through `sellSpotLot`; no runtime year was replayed in this audit. |

## Findings and fixes

`findings-and-fixes.md` ranks every finding by severity with the exact
file/symbol fix. `verification.md` records method, constraints and the
source-verified caller chains.
