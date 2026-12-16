# Cow farmer (dairy / beef cattle only) - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** cattle systems are broad and wired - herd acquisition, breeding/gestation Night resolution, dairy collection with parlor/robot gates, milk components/SCC, manure application and storage, processor and auction outlets, sale gates and health programmes all have registered tools and live engine owners documented in `lat.md`. Two source-level inconsistencies were confirmed this pass (dry-off alert day; milk price authority).
- **Economic result:** **not established**. No fixed-seed dairy-only or beef-only margin exists; the only committed anchor is the mixed scripted year, unprofitable on all three seeds.

Context: ruleset `realism_v1`, livestock detail `individual` (forced default, `src/farmbench/engine/run-config.ts#resolveLivestockDetail`), opening `standard`, horizon 365 days. No dispatcher probe was authorized, so runtime behavior is **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) | Fully functional |
| 3 | Reproduction | [stage-3-reproduction.md](stage-3-reproduction.md) | Fully functional |
| 4 | Feeding and health | [stage-4-feeding-health.md](stage-4-feeding-health.md) | Fully functional |
| 5 | Milk and growth | [stage-5-milk-growth.md](stage-5-milk-growth.md) | Partially functional |
| 6 | Manure and compliance | [stage-6-manure-compliance.md](stage-6-manure-compliance.md) | Partially functional |
| 7 | Sale | [stage-7-sale.md](stage-7-sale.md) | Fully functional |
| 8 | Profit | [stage-8-profit.md](stage-8-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
