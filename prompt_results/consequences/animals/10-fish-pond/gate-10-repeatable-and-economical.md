# Gate 10 - Repeatable and economical

A second pond cycle must reach a terminal state without harness faults; guard
paths must fail safely; support cost must stay separate from economic
viability.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`, `create_fish_harvest_work_order`, `harvest_fish_pond`, `sell_fish`. |
| Registration and availability predicate | Unconditional in phase; no cap on cycles beyond `MAX_FISH_PONDS` (20). |
| Handler | Pond handlers; harvest clears the pond so it can be restocked. |
| Engine mutation | Restock writes new `stockedYearIndex/Day`, resets growth/health/survival; lot ids get a unique suffix through `uniqueNoticeId`. |
| Scheduler/Night caller | `advanceAquacultureNight` each Night. |
| Persisted state | Pond record, structure, inventory lots, ledger. |
| Observation/alert | Season, mortality, oxygen, disease, harvest-ready notices. |
| Recovery action | Repair, care, ration; no pond retirement. |
| Buyer/disposal gate | `sell_fish` + lien guard. |
| Ledger/NAV settlement | Each cycle posts stock/care/repair/disposal/sale. |
| Exact source symbols | `stockFishPond` (1202-1284), `harvestFishPond` (1287-1449), `advanceAquacultureNight` (811-1095), `FISH_CENTS_PER_LB` comment (58-65), `POND_REPAIR_CENTS_PER_POINT` (126), `POND_CAPITAL_CENTS_PER_ACRE` (52); committed two-cycle test `tests/unit/engine/crop-animal-expansion.test.ts:586-651`. |
| Evidence class | source-verified; committed-artifact for the engine two-cycle test; no runtime probe. |

## Repeatability

- **Engine level: yes.** The committed test harvests, restocks the same pond,
  grows again, harvests again and asserts two distinct fish lot ids and no
  invariant failure (`crop-animal-expansion.test.ts:586-651`). Pond ids are
  generated from persisted state and lot ids are deduplicated.
- **Public tool level: no.** The first harvest cannot be completed because the
  harvest work order cannot be activated (FB-FISH-01). A second cycle is
  therefore unreachable through the agent surface.
- **Guard paths fail safely.** Overstock (`FINGERLING_CAP_EXCEEDED`),
  out-of-season (`OUT_OF_SEASON`), already stocked (`ALREADY_STOCKED`) and
  insufficient funds (`INSUFFICIENT_FUNDS`) all return without mutating state
  (1208-1241). Their codes are partly unregistered, so the dispatcher reports
  them as harness errors instead of clean refusals (FB-FISH-03).
- **No pond retirement.** `MAX_FISH_PONDS` and the field reservation are
  permanent for the run (FB-FISH-09), and the pond structure can be sold
  separately while the pond keeps running (FB-FISH-02).

## Support cost vs economic viability (source-derived arithmetic, per acre at the 500-fingerling cap)

| Item | Cents | Basis |
|---|---|---|
| Pond capital | 400,000 | `POND_CAPITAL_CENTS_PER_ACRE`, structure asset |
| Stocking (fingerling + feed) | 150,000 | 500 x (200 + 100) |
| Care, every 4th day for 120 days | ~15,000 | 30 x 500 (daily care would be 60,000) |
| Useful structure repair per cycle | 40,000 | 100 points x 400 (wear is >= 240 points/cycle) |
| Harvest, 45-55% survival, 1.5 lb/fingerling | 337-412 lb | 225-275 survivors x 1.5 |
| Revenue at B (500c/lb) | 168,750-206,250 | 337-412 x 500 |
| Revenue at A (550c/lb) | 185,625-226,875 | x 1.1 |
| Revenue at C (425c/lb) | 143,437-175,312 | x 0.85 |

Net before capital: at 45% survival and B grade,
`168,750 - 205,000 = -36,250`; at 55% and B, `+1,250`; at 55% and A,
`+21,875`. The published comment at `animal-enterprises.ts:58-65` claims a
positive margin from `1.5 lb x 500c x 1.1` over the 300c fingerling+feed
charge at ~45% mortality, but it does not include care or the structure wear
that a full grow-out always incurs. The capital is not lost if repaired, but
the forced-liquidation basis halves the structure (`structures: 0.5`,
`scoring.ts:1054-1080`) and the holding basis swings by the full 400,000c when
condition reaches 0 (FB-FISH-06).

## Gate verdict

**Partially functional.** The engine cycle repeats cleanly and guards fail
closed, but the public cycle cannot reach its first terminal state, the
support-cost arithmetic is marginal-to-negative at typical survival, and pond
assets are neither retirable nor safely saleable.
