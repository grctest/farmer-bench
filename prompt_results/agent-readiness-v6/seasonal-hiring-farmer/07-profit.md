# Stage 7 — Profit and repeatability

**Persona action:** compare thin vs timely crews under the same seed through schedulable capacity, task quality, overtime, hiring surge, payroll fines, comp claims and emergency losses into cash and dual-basis NAV; verify a second hire cycle, year-boundary payroll state, invariants and terminal settlement **without assuming profitability**.

**Stage verdict:** **Technically supported partially; economic viability Not verifiable.** Every cost the persona incurs reaches cash and NAV through the ledger and scoring seams, and the sim runs 365 days with year-boundary state. But no fixed-seed seasonal-hiring reference run exists, and no runtime season was probed — so neither seed-1 profitability nor the persona's profitability is established. The committed no-crew baseline is unprofitable on all recorded seeds.

## Gate table

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | All production/settlement levers are public tools; scoring reads are exposed by `get_nav_breakdown` (`registry/observability.ts`) and finance reports. |
| Reachable | Pass | Hiring, chores, work orders, payroll, insurance and emergency tools are available from the opening state (subject to cash). |
| Executed | Pass | Ledger `postLedgerEntry` and finance composer runs nightly (`finance-system.ts#createFinanceSystem`), scheduler dispatches work (`scheduler/index.ts#createSchedulerSystem`). |
| Effective | Pass (caveat) | Real capacity from hands (`capacity.ts:343-397`), real wage/fatigue/comp/penalty postings; but caller-trust defects SH-01–03 distort the intended economics. |
| Observable and recoverable | Pass | `get_nav_breakdown`, `get_upcoming_obligations`, `get_worker_performance`, observation alerts, `get_insolvency_status`. |
| Settled and durable | Pass | Cash recomputed from ledger on every posting; `wagesPayableCents` in obligations NAV (`scoring.ts:1583`); invariants run every validated tick and persisted read (`state/invariants.ts`); year-boundary stamps are absolute (`daysBetweenStamps`, `elapsedHireDays`). |
| Repeatable and economical | **Not verifiable** | No persona reference artifact; no runtime probe. A second hire cycle is structurally possible (no global one-shot hire guard; per-worker ids), but its profitability is unmeasured. |

## Complete trace

- **Public tools / exact schema:** `hire_worker`, `assign_task`, `pay_payroll`, `set_labour_reserve`, `resolve_night_emergency`, `get_action_capacity`, `get_nav_breakdown`, `get_upcoming_obligations`, `get_insolvency_status` — all single registrations, correct domains/phases (`lat.md/tool-catalog.md#Tool catalog#Machinery and labor`).
- **Registration & availability predicate:** `tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools:968` → `availableToolsForState:1054`; no shadow/duplicate for the named labour tools (source search of `name:` returned one entry each).
- **Handler → engine mutation:** hiring posts `labor`/`cash` (`registry/labor.ts:684-700`); chores accrue overtime/night premium hours and pay (`task-assignments.ts#planChore:1066-1075`); Night labour pass accrues wages, comp claims, quits (`labor-system.ts:963-1105`); finance composer posts insurance billing, payroll penalty, obligations, lending (`finance-system.ts:162-163`; `lat.md/finance-night.md`).
- **Scheduler / Night caller:** `scheduler/index.ts#createSchedulerSystem` dispatches against `phaseCapacity` and the same reserve budget `get_action_capacity` reports; `runScheduler` rejects negative field hours/non-integer resource counts (`lat.md/finance-night.md:55`). Hired hands with skill ≥ 0.5 and inside the 1.5× shift cap bind work orders; the 1.25× ramp tax reduces effective hours.
- **Persisted state and invariants:** `assertStateInvariants` (`state/invariants.ts`) runs clock, ledger, uniqueness (including `labour worker` at `:1438-1439`), scheduler, soil and per-domain checks on every validated tick and persisted read; `assertFoundationSeams` (`state/invariants-foundation.ts`) validates versioned seam enums/bounds. Ledger `assertLedgerBalanced` prevents mint/loss. Worker withholdings are reconciled by `labor.ts#assertWithholdingReconciled:449-474`.
- **Observation / alert:** observation cash-flow wall, `PAYROLL_*` notices, comp/quits/injury notices, `get_insolvency_status` reason and forced-liquidation payout (`lat.md/finance.md:65`), `get_nav_breakdown` basis labels (`scoring.ts#NAV_BUCKET_BASES`, `#navBasisLabels`).
- **Ledger / NAV settlement:** `scoreFarmRun` (`scoring.ts`) always returns holding and forced-liquidation bases; `deferredSaleClawbackCents`, `terminalSettlementPayout`, `FORCED_LIQUIDATION_HAIRCUTS`; `season/attempt.ts#terminalSettlementPosting` posts payout only on the forced basis. Bankruptcy gate `bankruptcyReason` is shared by snapshots/dispatcher/scoring. Hiring cost, wages, premiums, claims, fines and emergency losses all reach cash once via balanced postings; unpaid wages are an NAV liability.
- **Repeatability:** no global hire-once guard (`hire_worker` only blocks duplicate ids and >10 employed), so a second peak/hire cycle is structurally possible; payroll due stamps reset when the bill clears (`labor-payroll.ts:192-200`) and are absolute across the year boundary (`labor-system.ts:1072-1085`); notice and ledger once-keys dedupe retries.

## Economic result (reported separately)

- **source-verified:** wage floor 1,500c/h (`catalog/data/labour/labour.json`; cited in the sibling LCF-05), opening cash 10,000,000c and operating line 5,000,000c (`scenario.ts:82-83`); a 10-hand crew at 8h×365d would cost ≈ 43,800,000c — far above opening liquidity. A *thin* peak-season crew is cheaper, but no committed artifact prices its added output against its wages, comp, surge, fines and emergency losses.
- **committed-artifact:** `docs/reference/scripted-year-baseline.json` is a `standard`-ruleset, 365-day, no-crew scripted baseline on seeds 1/2/3, all `profitable: false` (profit −23,045,970 / −27,508,202 / −16,597,981c against 35,110,638c opening NAV, zero harvested lots). It is dated evidence, not proof of today's source or of this persona.
- **runtime-probed:** none. No fixed-seed public-dispatcher probe was run (no operator authorization), and no `bun test`/season run was executed.
- **Verdict:** technical support = **partial** (defects SH-01–04); economic viability = **Not verifiable / Not established**. Neither seed-1 generic profitability nor the reference baseline establishes this persona's profitability. A positive result would require committing a fixed-seed 365-day seasonal-hiring reference run with a margin decomposition (added gross output − hiring − wages − comp − penalties − emergency losses), replayed by `scripts/check-reference-year.ts`.

## Evidence matrix

| Claim | Evidence class | Symbol |
|---|---|---|
| Dual-basis NAV and bankruptcy gate | source-verified | `scoring.ts#scoreFarmRun, #computeNav, #forcedLiquidationNav, #bankruptcyReason` |
| Unpaid wages in obligations bucket | source-verified | `scoring.ts:1551-1583` |
| Invariants on every tick and read | source-verified | `state/invariants.ts`; `lat.md/invariants.md:5-7` |
| Year-boundary payroll/ramp arithmetic | source-verified | `labor-system.ts:1072-1085`; `labour-ramp.ts#elapsedHireDays:34-52` |
| Second hire cycle structurally possible | source-verified | `registry/labor.ts:325-341,637-641` |
| No-crew baseline unprofitable on seeds 1/2/3 | committed-artifact | `docs/reference/scripted-year-baseline.json` |
| Persona profitability | not established | no artifact; runtime not probed |

Runtime behavior was **not re-probed**; nothing in this stage claims a 365-day run reached terminal state.
