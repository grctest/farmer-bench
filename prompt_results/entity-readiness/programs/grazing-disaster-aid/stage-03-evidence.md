# Stage 3 — Evidence (`grazing_disaster`)

**Bottom line: PARTIAL (GD-02, GD-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `file_disaster_aid_documents` (`logistics.ts:2012-2075`) requires `pasture_records` and `loss_evidence` for grazing (via `REQUIRED_AID_DOCUMENTS`, `engine/disaster-aid.ts:41-53`). |
| Reachable | PASS | Filing tool validates `eventId`, `lossDay` and document ids (`logistics.ts:2038-2061`). |
| Executed | PARTIAL | `recordAidFiling` persists the filing; `evaluateDisasterAid` compares the claim to it (`engine/disaster-aid.ts:213-243`). The filing itself does not validate the event or state pasture acreage (GD-02). |
| Effective | PASS for notice | `claimNoticeMet(...,30)` is live (`engine/disaster-aid.ts:38,184-194`). |
| Observable | PARTIAL | Status tool shows `documents`, `filed`, `maxAcres` and `daysToNoticeDeadline` (`quotes.ts:867-880`) but uses the wrong event set and static pool (GD-03). |
| Settled | N/A | — |
| Repeatable | PASS by source | Filing replacement is keyed by `(eventId, yearIndex)` (`engine/disaster-aid.ts:89-98`). |

Runtime **not re-probed**; no claim that an agent actually filed or proved pasture loss in a run.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **evidence**, the current source is fully functional at the source-wiring level: `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/emergency-response.ts#REPLANT_SEED_UNITS/#REPLANT_YIELD_FACTOR`, `engine/water-operations.ts#applyReplantFieldCompletion`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The entity-level caveat (GD-01 (`apply_grant` is a second, ungated grazing-aid authority) GD-04 (No double-recovery cap against feed aid or insurance)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
