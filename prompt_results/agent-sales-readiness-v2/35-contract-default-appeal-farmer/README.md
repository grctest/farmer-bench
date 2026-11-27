# The contract default and appeal farmer — agentic readiness audit (v2 re-check)

**Verdict: ready with caveats.** A 50% buyer-default haircut and blacklist marker are posted by the live Night path, reputation loss is observable, and the appeal tool refuses to clear the marker without corroborating evidence. Two gaps: `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` is effectively inert at the published 0% recovery, and a granted appeal restores standing/reputation/markers but never cash.

## Method and evidence labels

- Grounded in `README.md` and non-test `lat.md` docs (`marketing-channels`, `compliance-trade`, `community-welfare`, `finance`, `validity-evidence`, `agent-readiness`).
- All claims are **source-verified** by opening cited files and tracing live callers. No fixed-seed dispatcher probe was completed (environment EIO; see prompt 29 README); no result is fabricated.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Due collections, standing and markers readable via `get_market_standing`. |
| 2. Collection | [stage-2-collection.md](stage-2-collection.md) | `settleDueCollections` posts cash for scheduled collections; haircut lands elsewhere. |
| 3. Haircut and delay | [stage-3-haircut-and-delay.md](stage-3-haircut-and-delay.md) | 50% haircut real; 30-day delay constant inert at 0% recovery. |
| 4. Blacklist | [stage-4-blacklist.md](stage-4-blacklist.md) | Marker written by settlement and enforced across sale paths. |
| 5. Reputation | [stage-5-reputation.md](stage-5-reputation.md) | Standing and reputation loss observable and priced. |
| 6. Appeal gate | [stage-6-appeal-gate.md](stage-6-appeal-gate.md) | Evidence gate live; seeded draw computed but unused. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | No paired default/appeal reference or runtime probe. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/reputation effects; appeal does not restore cash. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`src/farmbench/engine/marketing-contracts.ts:142`), applied at `:781-784`.
- `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:150`), used at `:848-850` and `:912`; `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:157`).
- `buyerDefaultKey` (`:145-147`) live at `:303,779,1286`; `recordDefaultReputation` (`engine/reputation.ts:255-267`) live at `:941,1281`.
- `appeal_contract_default` (`tools/registry/market-channels.ts:141-305`) → `appealEvidenceSatisfied` (`marketing-contracts.ts:168-183`) at `:168`; `restoreDefaultReputation` (`:189-212`) at `market-channels.ts:286`.
- `settleDueForwardContracts` (`marketing-contracts.ts:754-1373`) live at Night (`engine/market-system.ts:322`); `settleDueCollections` (`:310-358`) called at `:944`.
