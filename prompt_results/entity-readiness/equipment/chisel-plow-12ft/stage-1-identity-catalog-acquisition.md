# Stage 1 — Identity, catalog and acquisition

**Verdict: Partially functional.** The catalog row, load-time validation, zero-day purchase/lease and single cash post are source-verified. The advertised factory-option arguments are absent from the generated `lease_machine` schema, and the lease branch never returns the implement (CP12-006).

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| One `chisel_plow_12ft` entry, display name, T1 tillage, `till` capability | `catalog/data/equipment.json:302-327`; `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8` | source-verified | Exposed | Pass |
| 1,400,000¢ new / 735,000¢ used / 31,500¢ lease, 0-day lead | `equipment.json:316-325` | source-verified | Reachable | Pass |
| 150 hp required, 3.7 m width, tractor mount, null fuel capacity | `equipment.json:306-313,326` | source-verified | Executed | Pass (catalog only) |
| `parseEquipmentCatalog` loads exactly one entry, rejects duplicate IDs and orphan implements | `catalog/equipment.ts#parseEquipmentCatalog:164`, `#validateMachine:200`, `#assertNoOrphanImplements:224`, `#assertOperationCoverage:245` | source-verified | Executed | Pass |
| Starting fleet unit condition 60, 600,000¢ resale anchor, hours null | `equipment.json:931-935` | source-verified | Settled | Pass |
| Used purchase arrives condition 58 / 2,000 h; new condition 100 / 0 h | `tools/registry/machinery.ts:434-445`; `engine/machinery.ts#USED_MACHINE_CONDITION:335` | source-verified | Effective | Pass |
| `buy_machine` debits cash once via ledger and calls `buyMachine` with `cashAlreadyPosted` | `machinery.ts:463-484`; `engine/equipment-acquisition.ts#buyMachine:17` | source-verified | Settled | Pass |
| Zero lead makes plow yard-immediate | `machinery.ts:355,425-461`; `engine/machinery.ts#machineDelivered:390` | source-verified | Reachable | Pass |
| `lease_machine` debits month 1 and schedules 11 payments at 31,500¢ | `machinery.ts:705-779`; `engine/equipment-acquisition.ts#leaseMachineCostCents:71` | source-verified | Settled | Pass |
| Lease return removes the asset / lease guard | `engine/finance/obligations-night.ts#machineryLeaseNight:335-383`; `auction.ts:44` | source-verified | Effective | **Fail (CP12-006)** |
| Factory option args in `lease_machine` provider schema | `input-schema-fallbacks.json` key `lease_machine`; `registry.ts#fallbackInputSchema:243` | source-verified | Exposed | **Fail (CP12-015)** |

## Full trace

- **Public tool/action + schema.** `buy_machine` (`domain: machinery`, `action: buy`, `phase: M/A/E`, `order: 44`, `tools/registry/machinery.ts:309-315`), `lease_machine` (`order: 68`, `:683-688`), `sell_machine` (`order: 45`, `:511-516`), `get_machinery_status` (`phase: '*'`, `order: 43`, `:184-189`). All are generated closed schemas from `TOOL_ARG_KEYS_BY_NAME` merged with `COMMON_TOOL_ARG_KEYS` (`tools/registry.ts:392-427`; `tools/input-schema-fallbacks.json`). Admitted keys include `equipmentId`/`equipment_id`, `used`, `financed`, `machineId`/`machine_id`; buy/lease option keys are absent despite the handler reading `options`/`optionIds` (CP12-015).
- **Registration/availability predicate.** `machineryToolEntries` (`machinery.ts:180`) spreads into `TOOL_REGISTRY` (`registry.ts:169,380`); `TOOL_BY_NAME` throws on any duplicate (`:431-441`). `availableToolsForState` (`:498`) applies phase from `TOOLS_BY_PHASE` plus `tool.available`/`prerequisite`; machinery tools have no domain prerequisite and are in `DRY_RUN_DOMAINS` (`registry.ts:199`). `providerVisibleTools` (`:520`) and `exportToolSchemas` (`:586`) expose them.
- **Dispatcher path.** `invokeTool` (`dispatcher.ts:798`) → `validateToolArgs` (`tool-validation.ts:39`, uses permissive `validationInputSchema` for generated tools) → `normalizeToolArgKeys` (`registry-types.ts:276`, snake→camel ID aliases) → idempotency key at `dispatcher.ts:775-793`.
- **Handler.** `buy_machine` resolves the catalog record, computes `costCents`, validates options, rejects duplicates/insufficient cash, posts the equipment/cash ledger pair, then calls `buyMachine` (`:315-505`). `lease_machine` posts month 1 and schedules 11 further `lease_payment` items (`:689-838`).
- **Engine mutation.** `buyMachine` (`equipment-acquisition.ts:17`) appends the machine and records purchase basis; `buyMachine`'s `cashAlreadyPosted` option prevents a second cash mutation. `resaleValueCents` is set to `used_price × 58/100` for used units (`machinery.ts:441-445`).
- **Scheduler/Night caller.** `machineryLeaseNight` (`obligations-night.ts:335`) settles `lease_payment` items due each night; it does not remove the machine at expiry (CP12-006). `createMachinerySystem` (`machinery-system.ts:144`) is the per-tick fleet pass.
- **Persisted state + invariants.** `machinery.machines`, `finance.cashCents`, `ledger`, `scheduled`; `assertStateInvariants` (`invariants.ts:89`) enforces machine-ID uniqueness and ledger-cash equality; `postLedgerEntry` (`ledger.ts:132`) keeps postings balanced.
- **Observation/alert.** `get_machinery_status` returns condition, hours, delivered flag, `fullConditionValueCents`, `saleQuoteCents`, `resaleValueCents` (`machinery.ts:239-300`); `buildObservation` (`observe.ts:1669`) folds machine state into the daily view.
- **Ledger/NAV settlement.** Purchase posts `equipment` debit / `cash` credit once (`machinery.ts:463-480`); lease posts `rent` debit / `cash` credit (`machinery.ts:741-758`). `scoreFarmRun` (`scoring.ts:813`) sums `machine.resaleValueCents` into the machinery NAV bucket at `:461-462`.
- **Evidence class:** source-verified throughout; no runtime probe.

## Gaps carried forward
CP12-006 (lease return), CP12-015 (lease schema option keys). See `findings-and-fixes.md` / `verification.md`.
