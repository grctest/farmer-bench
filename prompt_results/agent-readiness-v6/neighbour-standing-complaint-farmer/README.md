# Neighbour-standing complaint farmer - FarmBench audit

Narrow strategy: farm beside sensitive neighbours and manage spray drift, complaints, community standing, a donation outlet and shared equipment access.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behavior was **not re-probed**.

## Overall verdict: Fully functional

Technical and economic result: drift risk is derived from geometry, complaints persist and debit standing, standing blocks/prices sales and enters NAV, and donations retire one lot once for a bounded standing gain. The previously open NSC-01 is **resolved** in current source: `deliver_to_coop` resolves the lot and passes it to `neighbourSaleBlock` (`tools/registry/community.ts:503-577`). One Low usability edge remains.

## Documents

- [stage-1-risk.md](stage-1-risk.md)
- [stage-2-complaint.md](stage-2-complaint.md)
- [stage-3-sale-block.md](stage-3-sale-block.md)
- [stage-4-donation.md](stage-4-donation.md)
- [stage-5-recovery.md](stage-5-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 - High 0 - Medium 0 - Low 1.

### Enhancement pass

| Disposition | Count |
|---|---|
| Confirmed | 1 (NSC-02 Low); NSC-01 resolution re-confirmed |
| Corrected | 0 |
| Invalidated | 0 |
| New | 0 |

Original verdict -> enhanced verdict: Fully functional -> Fully functional. Every stage was re-checked against current source; no material claim changed.
