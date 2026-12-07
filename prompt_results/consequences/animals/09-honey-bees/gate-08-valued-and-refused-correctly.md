# Gate 8 - Valued and refused correctly

Honey and hive outlets must consume the same grade, taint, residue, withdrawal and standing truth;
no premium relabel or weaker outlet bypass.

| Trace item | Evidence |
|---|---|
| Honey grading | `honeyGrade` (apiper-quality.ts:128-180) -> A/B/C/processing multipliers 1/0.9/0.72/0.4; smoke taint and residue drive processing/C. `honeyGradeFromHiveState` derives from persisted state, not caller labels (691-709). |
| Declared grade never trusted | Sale handler uses state grade; a caller `honeyGrade` label may only lower it (registry-livestock-sales.ts:194-206). |
| Buyer gate | `buyerChannelGate` suspends sale on `suspended` standing (apiary-quality.ts:963-993); used by honey sale (registry-livestock-sales.ts:1004). |
| Withdrawal | `livestockLotWithdrawalBlock` explicitly skips honey_extracted (livestock-sale-gate.ts:238), so apiary withdrawal is enforced by the apiary harvest/treatment path instead. |
| Hive sale | `sellHiveColony` refuses population 0 and health < 50 (distressed) but prices at raw book value (bees.ts:1952-1988). |
| Relabel bypass | Caller-declared grade cannot raise the lot; see above. |

## Verdict: Partially functional
Honey outlets share one persisted grade/standing truth and reject caller grade inflation. The hive
outlet does not consume taint/mite/residue in its price (B1), so a premium relabel of a colony is
possible through resale even though the honey path is guarded.
