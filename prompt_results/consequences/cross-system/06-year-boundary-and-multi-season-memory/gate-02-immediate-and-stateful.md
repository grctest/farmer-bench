# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Legacy fields are persisted state: `src/farmbench/engine/state/field-state.ts#FieldState` (`compaction`, `deepCompaction`, `rootingDepthCm`, `weedSeedbank`, `herbicideCarryover`, `fieldHistory`, `serviceCreditPostedYearIndex`, `lime` stamps), `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/herd-state.ts#HerdState` (`disease`, `quarantineUntilDay`, `treatments`), `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, ledger/finance seams.
- Most legacy stamps use absolute ordinals or year indices, not day-only labels - for example `field-state.ts` documents the greenhouse fault `untilDay` as a `yearIndex * 365 + day` ordinal.
- Writers are engine passes or paid tools, not caller labels.
