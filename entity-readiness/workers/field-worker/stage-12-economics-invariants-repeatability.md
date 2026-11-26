# Stage 12 — Economics, profit, invariants and repeatability

**Stage verdict: Not verifiable for economics; Not functional for repeatability.** A source-only audit can establish the structural defects (uncapped field wage, missing nightly recovery, ramp absent from capacity, worker duty loops with no crop/soil effect) but cannot claim a 365-day field-worker season succeeds or is profitable. No dispatcher probe, test run or live provider was authorized, so there is no `runtime-probed` evidence. Findings `FW-01`–`FW-10`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | All field-worker tools single-registered and schema-complete (source-verified) |
| Reachable | PASS | Hire/delegate/work-order prerequisites state-derived (source-verified) |
| Executed | PARTIAL | Real mutations on hire/payroll/soil test; worker crop effects absent (source-verified) |
| Effective | FAIL | Worker duties do not change production state (source-verified) |
| Observable + recoverable | PARTIAL | Misleading ramp/pay readout (source-verified) |
| Settled + durable | PASS | Wages, comp, penalties and soil tests settle/post once and survive ticks/year boundaries (source-verified) |
| Repeatable + economical | FAIL | Monotone fatigue and unenforced band (source-verified); profitability not re-probed (no runtime evidence) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| 4 phases/day, 365 days, canonical tick order with labor before finance | `src/farmbench/engine/clock.ts#PHASE_WINDOWS`; `src/farmbench/engine/tick.ts:26-45`; `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` | source-verified |
| State invariants run on each tick/snapshot | `src/farmbench/engine/state/invariants.ts:94`; `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Ledger cash equals finance cash; unique ids over 12 collections | `src/farmbench/engine/state/invariants.ts:789-851` | source-verified |
| Wages accrue once/night and pay once via `pay_payroll` | `src/farmbench/engine/labor-system.ts:865-869`; `src/farmbench/tools/registry/labor-payroll.ts:89-155` | source-verified |
| Payroll penalty and comp premium priced | `src/farmbench/engine/finance/payroll-night.ts:101`; `src/farmbench/engine/labour-management.ts:731-752` | source-verified |
| Hire band breach possible | `src/farmbench/tools/registry/labor.ts:175-189` | source-verified |
| Fatigue lockout without recovery | `src/farmbench/engine/labor-system.ts:713-740`; `src/farmbench/engine/labor.ts:93-96`, `:191-198` | source-verified |
| Ramp state derives from persisted hire stamps across years | `src/farmbench/engine/labour-ramp.ts:17-62` | source-verified |
| Soil-test maturity survives year boundary | `src/farmbench/engine/soil-test.ts:315-340` | source-verified |
| NAV reads cash and assets; no wages-payable liability bucket | `src/farmbench/engine/scoring.ts#computeNav` (no `wagesPayable` reference) | source-verified |
| Reference driver profitable only on seed 3 | `README.md:3-5`; `CHANGELOG.md:5-9` | committed-artifact |
| Prior persona margins generally not re-measured | `lat.md/agent-readiness.md:79-85` | historical |

## Full trace

- **Public tool / action + exact schema.** All 12 stages' tools enumerated in their docs; the season path uses `hire_worker` → `assign_task`/`delegate_work_order`/work-order tools → `pay_payroll` → read tools, all with generated or hand-written closed schemas from `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:380-429`).
- **Registration / availability predicate.** `TOOL_REGISTRY` single-sorted and uniqueness asserted (`src/farmbench/tools/registry.ts:380-441`); `providerVisibleTools`/`exportToolSchemas` at `:520-598`; `availableToolsForState` at `:498-517`.
- **Handler.** `invokeTool` enforces round budgets, bankruptcy gate, validation, idempotency, transcript (`src/farmbench/runner/dispatcher.ts#invokeTool`); dispatch validation at `src/farmbench/runner/tool-validation.ts:39-71` uses `validationInputSchema` then `inputSchema`.
- **Engine mutation.** `createLaborSystem.run` (`src/farmbench/engine/labor-system.ts:623-1096`) and `runNightDomainPasses` (`:583-614`) carry the daily/night labour loop; `runTick` (`src/farmbench/engine/tick.ts#runTick`) runs canonical systems then invariants.
- **Scheduler / Night caller.** `createStandardSystems` / `standardSystemNames` (`src/farmbench/engine/systems.ts`), `runScheduler` (`src/farmbench/engine/scheduler/index.ts`), finance composer (`src/farmbench/engine/finance-system.ts`). All are source-verified to exist and to be called; no runtime execution was performed.
- **Persisted state + invariants.** `FarmState` core + optional seams (`src/farmbench/engine/state/types.ts`), canonical envelopes (`src/farmbench/engine/state/canonical.ts`), snapshot hashing (`src/farmbench/engine/facade.ts#stateHash`, committed-artifact `lat.md/remediation-state.md:11-15`).
- **Observation / alert.** `buildObservation` (`src/farmbench/engine/observe.ts`), `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`); enabling tools on alerts (committed-artifact `lat.md/tools.md:19-24`).
- **Ledger / NAV settlement.** `postLedgerEntry` balanced postings (`src/farmbench/engine/ledger.ts`), `scoreFarmRun`/`computeNav` (`src/farmbench/engine/scoring.ts`), `assertNavBreakdownReconciles` (committed-artifact `lat.md/scoring.md:7-19`). Wages reach NAV only when paid from cash; unpaid wages are a payable, not a scored liability bucket (source-verified).
- **Exact source symbols.** `createStandardSystems`, `runTick`, `CANONICAL_SYSTEM_ORDER`, `assertStateInvariants`, `postLedgerEntry`, `scoreFarmRun`, `computeNav`, `invokeTool`, `validateToolArgs`, `TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`, `exportToolSchemas`, `settleWorkerPay`, `capacityResourcesForState`, `updateWorkerDay`.
- **Evidence class.** All code claims **source-verified**; the reference-profit figures are **committed-artifact**; the prior-persona note is **historical**. **No runtime-probed claim is made.**

## Economic reconciliation (source arithmetic only)

- Per-hour field wage is bounded by code only to `[1500, 3200]` when a catalog is present (`FW-01`), so the 1500–2600 field band is not a settlement constraint.
- Ramp ×1.25 and vague ×1.5 raise chore payCents via `effectiveHours` (`src/farmbench/engine/task-assignments.ts:794-803`) but are absent from work-order capacity and cost (`src/farmbench/engine/scheduler/capacity.ts:80-109`).
- Fatigue from chores is `2 × effectiveHours`, and there is no ordinary nightly recovery, so a worker accumulating ≥90 fatigue is permanently blocked (`FW-02`, `FW-09`).
- Wages, 1.5× overtime, 1.5% payroll penalty compounding (per-day rate), comp premium, hiring surges and training fees are all real costs; no field-specific revenue is minted by a worker duty (`FW-04`).
- **Conclusion:** technical support is partial; economic viability is **not verifiable** from source alone and must not be inferred from the scripted reference, which is profitable only on seed 3 and is a regression driver, not a field-worker evaluation (committed-artifact: `README.md:3-5`).

## Repeatability

Ramp day counts, soil-test maturity, performance scores, withheld pay and injury state all derive from persisted fields and use absolute `(yearIndex, day)` coordinates, so they survive tick, phase and year boundaries (source-verified). The season-level repeat is blocked by monotone fatigue and by the missing worker→crop effect, not by persistence. No second-season dispatcher run was performed.
