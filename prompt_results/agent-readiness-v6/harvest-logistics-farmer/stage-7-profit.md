# Stage 7 — Profit (harvest-logistics farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable.**

## Evidence matrix

| Item | Current source / evidence | Evidence class |
|---|---|---|
| Reference-year profitability | Root `README.md`: scripted driver unprofitable on seeds 1–3 | committed-artifact |
| Coordination economics | `harvest-logistics.ts#assignGrainCart/#bookCustomCrew`; `contractor-capacity.ts`; `machinery.ts#machineFuelBurnL/#applyMachineWear` | source-verified |
| Scoring / invariants | `scoring.ts#computeNav/#scoreFarmRun`; `state/invariants.ts#assertStateInvariants` | source-verified |
| Fixed-seed 365-day persona probe | Not executed | not re-probed |

## Complete trace

- **Technical support:** partially functional. Crew gating now has a live production consumer (V33-02 fixed), but cart starvation and straw fate remain non-productive (V33-01 High, V33-03 Medium), so two advertised coordination levers cannot change yield/cost through current source.
- **Economic viability:** **not verifiable from source alone.** No fixed-seed 365-day dispatcher run; committed reference year unprofitable on seeds 1–3 (committed-artifact) does not prove persona profitability.
- **Repeatability:** a second harvest cycle cannot be confirmed without a probe; guard paths source-supported.
- **Terminal state:** terminal scheduler, ledger, inventory, NAV and invariants source-present but not runtime-probed.

**Conclusion:** Technical support partially functional; persona economics not verifiable. No claim of seed-1 or reference profitability.
