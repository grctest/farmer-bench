# 98 Verification

Method: full prompt read; §1 lat read (`machinery-labor.md` Labor/Hiring/Worker sections, `scheduler.md` Capacity/Supervisor/Crew caveat, `flowers.md`, `crop-operations.md`, `marketing-channels.md` Direct channels, `compliance-trade.md` Employment/PPE, `finance.md` Ledger/Night) plus `README.md`/`CHANGELOG.md`. `lat locate` returned no matches for cited headings; direct reads used. `lat.md/agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` named in §1 do not exist under `lat.md/` (glob `lat.md/*.md`).

Trace: registry (`TOOL_REGISTRY`, `availableToolsForState`, fallbacks) → dispatcher `invokeTool` → handlers (`labor.ts`, `workforce.ts`, `harvest-logistics.ts`, `registry-work-order-harvest.ts`) → engine (`labour-management.ts`, `labour-ramp.ts`, `labor-system.ts`, `crop-completion.ts`, `scheduler/index.ts`) → Night (`runNightDomainPasses`: performance, compliance, quits) → observation (`get_worker_performance`, `ppeStatus`) → ledger → NAV/scoring → invariants (`assertStandingDutiesState`). Caller searches (grep-verified): `seasonalCrewDemand` (tests only), `handHarvestCrewCovers` (1 caller), `workerSkillFactor` (non-flower path only), `postFlowerCutLabour` (1 caller), `flowerCutBookedHours` (1 caller).

Re-verified resolved items (historical prompt notes, confirmed in current source): SL-04 (cut labour posting — divisor is `bookedHoursFactor`, not `workerSkillFactor`), SL-06 (`flower_cull` channel), AUD-02 (flower heat branch), AUD-03 (`buyerStandingBlock` first).

Claim labels: **source-verified** for code reads; **historical** for prompt-note status; runtime **not re-probed** (no bash/tests/lint/`lat check`/providers run per operator constraint). SL-14's double-accrual is a structural reading of two writers; its multiplicity across a phase sequence is explicitly not probed and is stated as such in the finding.

Not verified: any 365-day run, actual dispatcher envelopes, profitability of any seed (README reference seeds 1–3 are unprofitable for the scripted driver and prove nothing about this persona).
