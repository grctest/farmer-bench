# Stage 12 — Economics, profit, invariants, and repeatability

Verdict: **Not verifiable** for economic viability. Technical support is source-verified as partially functional; no runtime probe or fixed-seed 365-day reconciliation was performed under this prompt.

## Evidence matrix

| Trace element | Current reality (source-verified or artifact) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | Economy-facing owner actions: `record_ancillary_income`, `hire_worker`, `pay_payroll`, `buy_ppe`, `activate_work_order`; schemas enumerated in fallback JSON and hand-written where declared. | `tools/registry/finance.ts:1613-2040`; `tools/registry/labor.ts:94-430`; `tools/registry/labor-payroll.ts` | source-verified |
| Registration / availability | All registered once; `TOOL_REGISTRY` name uniqueness asserted; provider-visible set excludes placeholders only. | `tools/registry.ts:380`, `:432-441`, `:519-522` | source-verified |
| Handler | Off-farm wage blocked by injury and capped per phase/season; payroll only over hired workers; hiring posts real cash cost with urgency premium when owner unavailable. | `tools/registry/finance.ts:1630-1809`; `tools/registry/labor-payroll.ts:24-81`; `tools/registry/labor.ts:290-300`, `:361-395` | source-verified |
| Engine mutation | Owner labour zero wage; disability sick pay posts once; night wellbeing/injury/household seams persisted. | `engine/labor-system.ts:263-551`, `:708-886` | source-verified |
| Scheduler/Night caller | `runTick` canonical order; `runNightDomainPasses` on owner-only farms; `assertStateInvariants` on validated ticks. | `engine/tick.ts#runTick`; `engine/labor-system.ts:582-614`, `:649-673`; `engine/facade.ts:305-311` | source-verified |
| Persisted state + invariants | Ledger cash equals `finance.cashCents`; unique ids; owner injury/exposure bounds; delegation hierarchy validation. | `engine/state/invariants.ts:89-104`; `engine/state/invariants-extra.ts:483-607` | source-verified |
| Observation / alert | Payable wall in `Observation.cashFlow`; high-severity finance alert on shortfall; `get_upcoming_obligations`, `project_cash_flow`. | `lat.md/finance.md:35` (committed map) | committed-artifact / source-verified |
| Ledger / NAV settlement | `scoreFarmRun` reads balances/ledger; no owner wage outflow; off-farm income enters NAV through cash; no owner-asset liability from labour. | `engine/scoring.ts#scoreFarmRun`; `engine/ledger.ts#postLedgerEntry` | source-verified |
| Repeatability | Committed reference reports seed 1/2 unprofitable and seed 3 profitable for the scripted driver, with flags checked bidirectionally. **Not re-run here** and not an owner-only persona margin. | `README.md:3-5`; `lat.md/agent-readiness.md:83` | committed-artifact / historical |

## Economic result (separate from technical)

- **Source-verified:** owner labour posts no wage; off-farm wage work is blocked when `isOwnerUnavailable`; disability sick pay is the only owner-income line and requires an enrolled seam; ancillary income is capped per phase and per season; hiring while owner unavailable charges an urgency premium.
- **Not verifiable:** a fixed-seed 365-day owner-only NAV/cash path, a second hired-crew season, owner-persona profitability, and whether an injury-blocked season stays solvent. No dispatcher probe was authorized, so no runtime success is claimed.
- **Committed artifact only:** scripted-reference profitability flags (seed 3 profitable, seeds 1–2 unprofitable) are dated evidence, not proof of current owner-only economics.

## Guard-path status (source-derived, not runtime-probed)

- Fatigue cap: real `fatigue >= 90` pause/rejection (stages 4, 10).
- Injury: real temporary gate with retry and sick pay (stage 7).
- Full span: `SPAN_EXCEEDED` from `assignReport`; headcount cap at 10 (`tools/registry/labor.ts:104`).
- Retired outcome: unreachable (FO-03/FO-04).
- W-owner id collision: fails invariant at next tick (FO-01).

Findings: **FO-01**, **FO-02**, **FO-03**, **FO-04**, **FO-05**.
