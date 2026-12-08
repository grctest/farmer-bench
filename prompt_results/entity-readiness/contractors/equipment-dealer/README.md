# Equipment dealer (`equipment_dealer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-22-equipment-dealer.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.** (Enhancement pass: verdict unchanged - 8 confirmed, 3 corrected, 0 invalidated, 1 new.)

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts`): `equipment_dealer` = accuracy 0.65, bias 0.20, fee 0c, lag 0 days, 0.25 owner-hours, `sellsRecommendation: true` (`src/farmbench/engine/info-network.ts:105-114`). Every prompt-cited advice-source term matches. Correction: the prompt also cites a 365-day equipment loan; the dealer financing term is 1,095 days at an 8.0% prime with a rating spread (`src/farmbench/engine/credit.ts:693-702,783`), and catalog lead times are 0-42 days (`src/farmbench/catalog/data/equipment.json`, e.g. 7/14/21/28/35/42).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Source identity | Fully functional | table row above, distinct `kind: 'dealer'` |
| 2 | Conflict declared | Fully functional | `sellsRecommendation: true` - the source sells what it recommends |
| 3 | Fee/owner-hours | Fully functional | 0c fee but real 0.25 h owner time |
| 4 | Latency | Fully functional | 0-day lag |
| 5 | Noisy advice | Fully functional | accuracy/bias applied to the seeded advice draw: `adviceObservation` pulls the value by `bias` and scales noise by `1 - accuracy` (`src/farmbench/engine/info-network.ts:431-470`); the dealer new/used draw is in `dealerEquipmentRecommendation` (`src/farmbench/engine/equipment-advice.ts:39-89`), not in info-network.ts |
| 6 | Persistence/observation | Fully functional | advice records persist and are read through the information tools (`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`) |
| 7 | No price authority | Fully functional | advice is a suggestion, never a market or catalog price |
| 8 | Profit/invariants | Not established | free advice with 0.65 accuracy is cheap to consult; value depends on decisions |

## Findings

No material finding. The declared conflict is the honest design feature: the agent knows the dealer is biased.

Enhancement pass - new findings (full evidence, fixes and regression scenarios in [verification.md](verification.md)):

- **NEW-01 (Low, source-verified)** - `topic=equipment` is a paid dead end for every non-dealer source: `get_advice` charges the source's fee and owner hours, but `dealerEquipmentRecommendation` returns null unless `sourceId === 'equipment_dealer'`, so no recommendation or `enablingTool` is returned (`src/farmbench/tools/registry/info-advice.ts:345-360,568-577,768-770`; `src/farmbench/engine/equipment-advice.ts:42-44`).

Method: [verification.md](verification.md).
