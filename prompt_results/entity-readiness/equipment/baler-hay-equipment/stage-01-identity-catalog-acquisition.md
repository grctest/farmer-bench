# Stage 1 — Identity, catalog and acquisition

**Question:** Is `baler_hay_equipment` exactly one catalog identity with the published price/lead/capabilities, and do buy and lease debit cash once and activate only after the lead time?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial — lease also waits 7 days; economics unproven | source-verified / not re-probed |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| One entry, price 3,500,000¢ / used 1,837,500¢ / lease 78,750¢, lead 7 d, 75 hp, 1.5 m, capabilities `bale_straw`+`bale_forage` | `src/farmbench/catalog/data/equipment.json` id `baler_hay_equipment` | source-verified | Pass |
| `bale_straw` and `bale_forage` are distinct operations (not aliases) | `src/farmbench/catalog/equipment.ts:8` `EQUIPMENT_OPERATIONS` | source-verified | Pass |
| Catalog loads/validates (orphan-tractor and operation-coverage checks) | `src/farmbench/catalog/equipment.ts:191` `parseEquipmentCatalog`, `:250` `assertNoOrphanImplements`, `:282` `assertOperationCoverage` | source-verified | Pass |
| Buy selects catalog price (used: used price) and lead time | `src/farmbench/tools/registry/machinery.ts:820` `buy_machine`, cost ~`:884`, `equipmentLeadTimeDays` `src/farmbench/engine/machinery.ts:652` | source-verified | Pass |
| Used unit arrives condition 58 / 2000 h | `src/farmbench/tools/registry/machinery.ts:1154`, `USED_MACHINE_CONDITION` `src/farmbench/engine/machinery.ts:639` | source-verified | Pass |
| Second purchase refused, lead-time horizon refusal | `buy_machine` `DUPLICATE_EQUIPMENT`, `LEAD_TIME_EXCEEDS_HORIZON` | source-verified | Pass |
| Lease charges monthly lease and schedules 11 more | `src/farmbench/tools/registry/machinery.ts:1653` `lease_machine`, `leaseMachineCostCents` `src/farmbench/engine/equipment-acquisition.ts:107` | source-verified | Pass |
| Cash posted through the ledger, asset added once | `applyEffects` post + `buyMachine(..., {cashAlreadyPosted:true})` `src/farmbench/engine/equipment-acquisition.ts:58` | source-verified | Pass |

## Trace

`buy_machine` / `lease_machine` (`machinery` domain, phase `*`/`M/A/E`) → schema from `exportToolSchemas` → handler `src/farmbench/tools/registry/machinery.ts:820` / `:1653` → catalog lookup by `equipmentId` → `postLedgerEntry` through `applyEffects` (equipment debit / cash credit; rent debit / cash credit for lease) → `buyMachine` adds the machine → `availableYearIndex/availableDay` stamped when lead > 0 → `machineDelivered` (`src/farmbench/engine/machinery.ts:694`) gates binding → `assertStateInvariants` on post-invoke state (`src/farmbench/runner/dispatcher.ts`).

## Specifics and gaps

- Both bale operations are separate capability strings; the baler row lists both, so neither is a shadow alias of the other.
- Used price is a catalog literal, not derived from condition 58; that is consistent with the prompt's stated 1,837,500¢.
- **Gap:** the lease path uses `equipmentLeadTimeDays` too, so a leased baler also waits 7 days. The prompt's "activate only after the lead time" is satisfied, but a lease is not yard-immediate for this entity.
- No runtime probe was performed; dispatch success is not established, only the source path.
