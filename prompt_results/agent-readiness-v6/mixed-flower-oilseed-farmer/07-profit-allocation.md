# 95 Stage 7 — Profit allocation

| Gate | Evidence |
|---|---|
| Per-crop budget | `flowerEnterpriseBudget(state,cropId,year)` per flower crop (`flower-enterprise.ts:576-644`) + observation roll-up (`:646-693`); oilseed has generic crop-plan/ledger reads. Revenue keyed by `: <cropId>` memo credits (`:176-191`) — flower/oilseed revenue separable in ledger. |
| Defect MX-B (=MX-07, confirmed open) | `NavBreakdown` (`scoring.ts:70-116`) has cash/inventory/structures/growingCrops/… — **no flower bucket**. `computeDetailedNav` (`:1652-1667`) emits per-lot `lotLines` (productId/unit/quantity/value, `zone-observability.ts:263-291`) from which a flower subtotal can be summed manually, but no aggregate flower NAV line exists. Mixed-enterprise contribution cannot be read from NAV in one field. |
| Costs | Shared labour/rotation/cooling are not allocated between enterprises in any readout found (flower budget counts cooler cost once — `flower-enterprise.ts:659-661`). |
| Settled | Cash/receivables post per sale path (stage 6); NAV totals reconcile (`detailedNavSync`, `nav.ts:78`). |

**Stage verdict: Partial.** Allocation is reconstructable from lotLines+ledger, not reported.
