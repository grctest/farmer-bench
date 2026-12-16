# Apiary-to-orchard pollination-grade farmer - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** the seam between rented colonies and a perennial block exists - contracts reserve colonies, `rentedHivesForField` attributes real colonies to the field, `pollinationFactor`/`pollinationSensitivity` feed crop benefit, `contractBloomSpray` derives spray evidence from persisted work orders, and the apiary fee settles with once keys. Two limits were confirmed: only the strawberry profile bears within 365 days, and a bloom-spray breach never touches the fruit grade.
- **Economic result:** **not established**. Orchard blocks (apple 4y, grape 3y, peach 3y, cherry 5y) cannot bear in one season; the mixed reference is unprofitable on seeds 1-3.

Context: `realism_v1`, opening `standard`, 365 days. No dispatcher probe authorized - **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Contract | [stage-1-contract.md](stage-1-contract.md) | Fully functional |
| 2 | Placement | [stage-2-placement.md](stage-2-placement.md) | Fully functional |
| 3 | Bloom overlap | [stage-3-bloom-overlap.md](stage-3-bloom-overlap.md) | Partially functional |
| 4 | Spray breach | [stage-4-spray-breach.md](stage-4-spray-breach.md) | Partially functional |
| 5 | Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Partially functional |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
