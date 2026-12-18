# Stage 9 — Failure modes and recovery (`solar`)

**Verdict: Fully functional** (source-verified). Each enumerated rejection is specific, leaves state untouched and names a registered recovery tool; storm damage and missing-enabling-tool paths are wired.

## Evidence matrix

| Failure mode | Rejection code | Source symbol | Recovery / enabling tool |
|---|---|---|---|
| Standing crop | `FIELD_HAS_CROP` | `diversified-enterprises.ts#convertFieldToEnergy` 695–701 | `terminate_crop` (registered) |
| Already converted | `ALREADY_CONVERTED` | same, 702–704; once-key replay guard 748–756 | `get_enterprise_status` / `retire_enterprise` |
| 20-site cap | `RECORD_CAP_EXCEEDED` | same, 706–708 | none in data — SO-CAP-HINT (Low) |
| Insufficient cash | `INSUFFICIENT_FUNDS` | same, 712–726 | `borrow_operating_line` (registered) |
| Duplicate settlement | `ALREADY_SETTLED` | `#settleEnergyContracts` 903–919; `#settlePowerExport` 673–692 | `get_power_status` / no action |
| Caller-supplied kWh | ignored/ineffective | `#settlePowerExportTool` `ignoredArgs`; `#settleEnergyContracts` takes no kWh | `get_power_status` advisory only |
| Storm damage | structure condition write → derate | `infrastructure-assets.ts#applyStructureWeatherDamage` via `events.ts` 1189–1195 | repair/rebuild structure path; repair path exists generally |
| Missing enabling tool | `NO_ENERGY_SITES`, `NO_POWER_EXPORT`, `NOT_FOUND`, `PRECONDITION_FAILED` | `settleEnergyContracts` 911–918; `settlePowerExport` 693–702; `retireDiversifiedEnterprise` 1415–1417; export tool GRID_DOWN branch | `convert_field_to_energy`, `settle_energy_contracts`, `get_power_status`, `release_lien` |

All emitted codes are registered in `src/farmbench/tools/tool-codes.ts`; all named enabling tools are registered (`field-work.ts#terminate_crop`, `finance.ts#borrow_operating_line`, `finance-credit.ts#release_lien`, `observe.ts#get_fields`, `livestock.ts#buy_livestock`, `diversification.ts` energy tools, `operations.ts#get_power_status`).

## Complete trace

- **Public tool/action and schema.** `convert_field_to_energy` (hand-written closed schema), `settle_energy_contracts`, `sell_power_export`/`settle_power_export`, `retire_enterprise` (hand-written closed schema), `get_power_status`. Every rejection returns the **original state** object plus a code and data; no handler posts money on a failure branch.
- **Registration / availability predicate.** All are provider-visible, phase `M/A/E` (status `'*'`), registered once, no hidden prerequisite. Failure codes are in the canonical tool-code vocabulary so the dispatcher classifies them as `rejected`, not `HARNESS_ERROR`.
- **Handler / engine mutation.** Guards precede postings: technology, field, crop, conversion, cap, cash and once-key for conversion; `due`, day-365 and once key for settlement; lien, grid, once key and meter balance for export; asset existence, payable coverage and once key for retirement. Replay-safe via `postLedgerEntry` once-key short-circuit and `hasLedgerOnceKey`. No branch mints cash: cash recomputes from `accountBalanceCents(ledger,'cash')` only after a balanced posting.
- **Scheduler/Night caller.** Storm events trigger `applyStructureWeatherDamage` on all structures (no `structureIds`/`fieldId` filter at the live caller), so the energy-site structure is damaged and settlement reads the derived `energyCapacityFactor`. Night can also set `gridUp = false`, producing `GRID_DOWN`/`PRECONDITION_FAILED` on export while leaving the meter intact.
- **Persisted state and invariants.** No destructive state on rejection; once keys and stamps persist; `assertStateInvariants` runs each tick, so a partial write would be caught.
- **Observation/alert.** Each rejection includes at least a specific code; most include `enablingTool`. `get_enterprise_status` and `get_power_status` disclose prerequisites (cap, cash, due day, grid, lien).
- **Ledger/NAV settlement.** No posting on any failure branch; recovery paths (`borrow_operating_line`, `retire_enterprise`, `release_lien`, `terminate_crop`) are real registered mutations, so an agent can recover without a harness reset.
- **Exact source symbols.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`, `#settleEnergyContracts`, `#retireDiversifiedEnterprise`, `#diversifiedLifecycleKey`; `src/farmbench/engine/power-system.ts#settlePowerExport`, `#powerExportQuoteCents`; `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`, `#settlePowerExportTool`; `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`; `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/events.ts` storm-damage caller; `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`.

## Findings

- **SO-CAP-HINT (Low)** — the only rejection lacking an enabling-tool hint is `RECORD_CAP_EXCEEDED`; see `findings-and-fixes.md`.

[Back to index](README.md).
