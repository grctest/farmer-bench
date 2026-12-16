# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified.
- Regrade/test/cleanout/wait-out/repair/appeal are reachable and bounded: `src/farmbench/engine/drying.ts#dryGrainLot`; residue screen tool (`src/farmbench/tools/registry/food-safety-residue-lab.ts`); `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`; withdrawal expiry (`src/farmbench/engine/livestock-health.ts`); `src/farmbench/engine/machinery.ts#repairMachine`; `appeal_contract_default` in `src/farmbench/tools/registry/market-channels.ts`.
- Charged once: `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; drying `src/farmbench/engine/drying.ts#dryerBatchOnceKey`; processor slots `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`; custom work `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`.
- No recovery restores premium value for free; withdrawal still blocks after treatment.
