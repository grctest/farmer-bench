# 41 - Value-added goods farmer audit (agent-sales-readiness-v2)

Audit of the value-added finished-good sales tech tree (cheese, butter, canned,
cured, frozen, flower goods) for agentic readiness over a 365-day season.
Source-only audit: runtime behavior is **not re-probed** (see
`verification.md`).

Lens: finished goods have published prices and spoilage rejection.

## Stage documents

| Stage | Document | Headline result |
|---|---|---|
| 1 Orientation | `01-orientation.md` | `get_value_added_status` exposes lines, batches, shelf life, prices and expected revenue; observation shows only counts. |
| 2 Lines | `02-lines.md` | `PROCESSING_LINES` drives yields, costs, prices and shelf lives in code, but is not catalog-loaded and has no calibration band. |
| 3 Price helper | `03-price-helper.md` | `finishedGoodPriceCentsPerKg` has live callers in `sell_product` and `sell_direct` and sets the settled price. |
| 4 Sale tool | `04-sale-tool.md` | `sellFinishedGoodLot` is a private helper reachable through `sell_product`; it posts cash through `sellSpotLot`. |
| 5 Spoilage | `05-spoilage.md` | `EXPIRED_PRODUCT` is enforced before cash on both outlets, but the refusal names no disposal tool and the first matching lot can block fresh stock. |
| 6 Caller price | `06-caller-price.md` | Caller price args are echoed as ignored; the engine register price is used. |
| 7 Probe | `07-probe.md` | Source-traced in-date vs expired expectations; not executed. |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | Cash, inventory, standing and NAV-relevant write-downs mutate; no runtime year replayed. |

## Findings and fixes

`findings-and-fixes.md` ranks every finding by severity with the exact
file/symbol fix. `verification.md` records method, constraints and caller
chains.
