# Stage 8 — Winter lay-up and cold start

**Stage verdict:** Functional. Lay-up posts 8,500¢ once, is invoked by the machinery Night pass, and suppresses cold-soak loss; cold-start risk is 0.25 with summer diesel in a freeze and overnight loss is capped at 8% for at most 6 exposures/year. All values consume persisted machine state. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` = 8500¢ | `tools/registry/machinery-logistics.ts#layUpToolEntry:705-810` (ledger `:751-767`); `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968` | source-verified | Executed / Settled | Pass — one balanced `repairs`/`cash` posting; `finance.cashCents` from ledger |
| `applyMachineLayUp` invoked by machinery system at Night | `engine/machinery-system.ts#applyMachineLayUp:990-1057`; called at `:301-309` when `clock.phase === 'night'` | source-verified | Executed | Pass — `standard` lays up only `layUpRequested` machines (`:991-1001`), avoiding double post when the tool already stamped `laidUp` (`:1002-1004`) |
| Cold start with summer diesel in freeze → risk 0.25 | `engine/machinery.ts#coldStartFailureRisk:998-1004`; computed in status `tools/registry/machinery.ts:279-281` and risk added to breakdown odds `machinery-system.ts:182-185,215` | source-verified | Effective | Pass |
| `machineColdExposureLossPct` up to 8% per night, ≤6 exposures/year | `engine/machinery.ts#machineColdExposureLossPct:1011-1028` (`Math.min(8, ...)` at `:1025`); `engine/machinery-system.ts#applyMachineColdExposure:1064-1136` (`exposureCount >= 6 ? 0` at `:1103`) | source-verified | Effective | Pass |
| Consumes persisted state, not only a notice | `machinery-system.ts:1086-1119` writes `condition`, `resaleValueCents`, `coldStartRiskPct`, `lastColdExposure*`, `coldExposureCount`; lay-up writes `laidUp`, `layUpYearIndex`, `layUpDay` (`:1030-1040`) | source-verified | Durable | Pass |
| Actionable recovery / alerts | `MACHINE_COLD_EXPOSURE` notice enabling `lay_up_machine` (`:1124-1135`); `machine:cold_start` alert enabling `refuel` (`observe-alerts.ts:921-930`); `machine:laid_up` alert (`:931-939`); `FUEL_GELLING_RISK` (`:905-915`) | source-verified | Observable / Recoverable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `lay_up_machine` (`domain: machinery`, `action: lay_up_machine`, `phase: M/A/E`), **hand-written closed schema** `inputSchema: { type: 'object', additionalProperties: false, properties: { machineId: { type: 'string' } } }` (`machinery-logistics.ts:714-720`); `refuel` for winter-grade swap (`graph` schema admits `grade`). Validation `runner/tool-validation.ts#validateToolArgs`; aliases `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** `layUpToolEntry` spread at `tools/registry/machinery.ts:841`; single entry (`registry.ts:380-441`); `ALREADY_LAID_UP` / `INSUFFICIENT_FUNDS` non-destructive rejections.
- **Handler:** `lay_up_machine` checks year stamp and cash (`:734-750`), posts 8,500¢ (`:751-767`), stamps `laidUp`/`layUpRequested`/`layUpYearIndex`/`layUpDay` (`:768-775`), publishes `MACHINE_LAID_UP` notice (`:785-798`).
- **Engine mutation:** `state.machinery.machines` protective seam; `state.ledger`, `state.finance.cashCents`; cold exposure mutates `condition`/`resaleValueCents` via `fullConditionValueCents` basis (`:1110-1113`).
- **Scheduler / Night caller:** `createMachinerySystem.run` Night branch at `machinery-system.ts:301-309` calls `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure`; tick order `engine/tick.ts#CANONICAL_SYSTEM_ORDER:30,35`.
- **Persisted state + invariants:** lay-up stamp keyed by year index, so a second season can re-lay-up; condition stays 0..100 and resale safe integer (`invariants.ts:896-906`); `assertConditions` in `invariants-extra.ts`.
- **Observation / alert:** status `laidUp`, `layUpYearIndex`, `layUpDay`, `coldStartRiskPct`, `freezing`, `freezingBasis` (`machinery.ts:276-284`); alerts/notices listed above.
- **Ledger / NAV settlement:** one lay-up posting at tool invocation or Night (`repairs` debit / `cash` credit, never both for one machine-year); cold loss changes resale and therefore machinery NAV (`scoring.ts:461-462`).
- **Callers / rollback / duplicates / units:** `applyMachineLayUp` and `applyMachineColdExposure` have single Night callers; `uniqueNoticeId`/`addNoticeOnce` prevents duplicate notices; integer cents; no runtime probe.

## Finding references

- No stage-specific finding. `SL-012` documents published-vs-catalog price drift elsewhere; lay-up cost matches exactly.
