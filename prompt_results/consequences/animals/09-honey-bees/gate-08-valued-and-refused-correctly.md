# Gate 8 - Valued and refused correctly

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Outlets**: honey spot/neighbour/contract sales through `honeyTradeBlocked` and
  `src/farmbench/engine/apiary-quality.ts#buyerChannelGate`; hive resale
  (`src/farmbench/engine/bees.ts#sellHiveColony`); dead-colony disposal (`#disposeColony`).
- **Gate**: honey grade from persisted storage state (`honeyGrade`, multipliers 1/0.9/0.72/0.4,
  residue or heavy smoke taint -> `processing`); buyer standing bands (preferred +6%, reliable +2%,
  watch 0, suspended -15% and blocked); caller grade may only lower.
- **Hive sale**: `sellHiveColony` refuses a contract-reserved colony
  (`CONTRACT_REVIEW_REQUIRED`), a dead colony (`NO_LIVE_COLONY`) and a distressed colony
  (`COLONY_DISTRESSED`); `disposeColony` settles the write-off.
- **Gap**: neither hive outlet applies buyer standing or honey withdrawal (BE-01).

Result: **PASS with caveat**.
