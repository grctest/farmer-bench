# Stage 2 — Event authority (`grazing_disaster`)

**Bottom line: PARTIAL (GD-01, GD-02).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `claim_disaster_aid` accepts `kind='grazing'`, `eventId`, `fieldId`, `lossDay`, `reportedDay`, `acres` (`disaster-aid.ts tool:92-118`). |
| Reachable | PARTIAL | Requires an active event whose tick window covers the loss day and membership in `FORAGE_DISASTER_EVENTS` (`engine/disaster-aid.ts:157-183`); prerequisites require acreage report and insurance (`disaster-aid.ts tool:121,178-190`). |
| Executed | PARTIAL | `evaluateDisasterAid` applies notice, documents, filing, acre and pool checks (`:184-276`); the `apply_grant` grazing path skips all event/filing checks (GD-01). |
| Effective | PARTIAL | Payment = `acres × 6,000¢` capped by pool (`engine/disaster-aid.ts:258-261`); with a filing, acres/loss day are persisted values (GD-02). |
| Observable | PASS | Specific codes `UNLINKED_EVENT`, `LATE_NOTICE`, `INVALID_LOSS`, etc. (`:128-143`), mapped at the tool (`:164-177`). |
| Settled | PASS | Receivable and scheduled item only on eligibility (`:205-249`). |
| Repeatable | NOT PROBED | — |

**Fix and regressions** for GD-01/GD-02 in `findings-and-fixes.md`. Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **event authority**, the current source is fully functional at the source-wiring level: `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/emergency-response.ts#REPLANT_SEED_UNITS/#REPLANT_YIELD_FACTOR`, `engine/water-operations.ts#applyReplantFieldCompletion`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The entity-level caveat (GD-01 (`apply_grant` is a second, ungated grazing-aid authority) GD-04 (No double-recovery cap against feed aid or insurance)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
