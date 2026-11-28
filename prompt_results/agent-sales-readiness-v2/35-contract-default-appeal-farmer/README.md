# The contract default and appeal farmer — agentic readiness audit (current-source re-run)

**Verdict: ready with caveats.** The 50% buyer-default haircut and blacklist marker are posted by the live Night path, reputation loss is observable, and the appeal tool refuses to clear markers without corroborating evidence. Open gaps: the 30-day collection-delay constant is inert at the published 0% recovery, a granted appeal restores standing/reputation/markers but never cash, there is no paired reference case, and a dead seeded draw plus flat +30 restoration misrepresent the outcome.

## Method and evidence labels

Docs-first grounding: root `README.md` plus non-test `lat.md` docs — `marketing-channels#Forward contracts and collections`, `compliance-trade#Records and logbooks`, `community-welfare#Counterparty reputation`, `finance#Ledger`. Persona: fixed seed `--seed 1`, sign a forward, force a default, appeal without and with marker evidence, compare cash/reputation.

- **source-verified** — file opened, symbol and live-caller chain traced in current `src/`.
- **committed-artifact** — published JSON scenario inspected, not executed.

No live model and no dispatcher run; no runtime cash delta claimed.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Due collections, standing and markers readable via `get_market_standing`. |
| 2. Collection | [stage-2-collection.md](stage-2-collection.md) | `settleDueCollections` posts cash for scheduled collections; haircut lands upstream. |
| 3. Haircut and delay | [stage-3-haircut-and-delay.md](stage-3-haircut-and-delay.md) | 50% haircut real; 30-day delay inert at 0% recovery. |
| 4. Blacklist | [stage-4-blacklist.md](stage-4-blacklist.md) | Marker written by settlement and enforced across sale paths. |
| 5. Reputation | [stage-5-reputation.md](stage-5-reputation.md) | Standing/reputation loss observable and priced. |
| 6. Appeal gate | [stage-6-appeal-gate.md](stage-6-appeal-gate.md) | Evidence gate live; seeded draw computed but unused. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | No paired default/appeal reference or runtime probe. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/reputation effects; appeal does not restore cash. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts (source-verified)

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`engine/marketing-contracts.ts:142`) applied at `:781-784`.
- `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:150`) used at `:848-850,912`; `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:157`); `APPEAL_REPUTATION_RESTORATION_POINTS = 30` (`:160`).
- `buyerDefaultKey` (`:145`) live at `:303,779,1286`; `recordDefaultReputation` (`engine/reputation.ts:255`) live at `:941,1281`.
- `appeal_contract_default` (`tools/registry/market-channels.ts:141-305`) → `appealEvidenceSatisfied` (`marketing-contracts.ts:168-183`) at `:168`; `restoreDefaultReputation` (`:189-212`) at `market-channels.ts:286`.
- `settleDueForwardContracts` (`marketing-contracts.ts:754`) live at Night (`engine/market-system.ts:322`); `settleDueCollections` (`:310`) called at `:944`.
