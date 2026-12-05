# Biosecurity / reportable-disease farmer — audit index (53)

- Prompt: `prompts/scenario-prompts/53-biosecurity-disease-farmer.md`
- Method: source-first trace `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler (manage_livestock layered dispatch) → engine → livestock tick/Night (labor-system, livestock-tick) → observation → ledger/NAV → invariants`. No bash/tests/lint/typecheck/lat check/scripts/providers. Runtime **not re-probed**.
- Evidence: **source-verified** / **committed-artifact** / **historical** (BF-01/02/03 prompt notes, re-verified) / runtime-probed: none. Persona baseline seed 1 / 365 days narrated only, not executed.

## Verdicts (separate)

- **Overall: Partially functional.**
- **Technical support: Partially functional** — movement/standstill/sale-gate spine is genuinely state-derived and shared across outlets, and natural disease + SEIR run at Night; but reportable-disease declaration is caller-creatable for every pathogen except a weakly-gated HPAI, which unlocks 50% depopulation indemnity on a healthy herd; depopulation leaves no disposal obligation; evasion fines have no Night backstop.
- **Economic viability: Not established** — observed cash flows are prevention/movement fees vs blocked-sale delays vs mortality vs indemnity. The indemnity channel as sourced (caller-created standstill → depopulate at 50% of book value, bypassing sale gate) is an exploitable liquidation route, not evidence of a viable containment business. Generic reference profitability (`README.md:3`, scripted driver unprofitable seeds 1–3 committed) proves nothing for this persona.

## Stage index

1. [1-orientation.md](1-orientation.md) — `get_herd_status`, `get_livestock_movements`, `manage_livestock inspect/standstill_status`
2. [2-prevention.md](2-prevention.md) — `husbandry_task vaccinate`, `schedule_health_programme`/`run_herd_diagnostic`, `manage_predation`
3. [3-arrival-control.md](3-arrival-control.md) — `buy_livestock` → arrival standstill → movement certificate; unreported evasion
4. [4-outbreak.md](4-outbreak.md) — `advanceHerdDisease`/`advanceAnimalsSeir`, `report_disease` → `orderStandstill`
5. [5-standstill-and-sale-gates.md](5-standstill-and-sale-gates.md) — `livestockSaleGate` across all outlets
6. [6-depopulation.md](6-depopulation.md) — `depopulate`, indemnity, disposal residue
7. [7-profit.md](7-profit.md) — reconciliation, repeat containment cycle, economics

Plus [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Top findings

- **High BF-A** — Any reportable pathogen (FMD/TB/ASF/…) can be declared on a healthy herd with no live outbreak or verified evidence; HPAI's `evidenceArtifactId` is an unchecked non-empty string. `depopulationPlan` then pays 50% indemnity. Caller-created vs live outbreak are not distinguished except for HPAI-presence.
- **Medium BF-B (BF-02)** — Evasion fine posts at movement-permit time (avian/HPAI) and inside sale-gate success path only; no Night sweep posts it. An evasion marker reaching state any other way (migration, loaded snapshot) is never fined deterministically.
- **Medium BF-C** — Depopulation removes head/value with no carcass/disposal movement, cost, or deadline; invalid/missing `head` defaults to **whole herd**.
- **Medium BF-D** — Post-gate validation failures at some outlets (auction unsold/lot-hold/transport) return pre-gate `state`, discarding the gate-posted evasion fine.
- **Medium BF-E** — `husbandry_task vaccinate` stores efficacy 1.0 (`vaccinateHerd` default) despite cold-chain roll, unlike health-programme path which passes real efficacy.

## Prompt-note re-verification

- BF-01 gate-before-mutation at outlets with `evasionFinePosted` echoed/available: **largely verified** in source (stage 5), with BF-D rollback exceptions.
- BF-03 movement ring retains `purchaseOnFile.certificateId`; `issueMovementCertificate` persists `evasionMarker`: **verified** (`livestock-movements.ts:162-192,287-292`), with BF-B caveat.
- BF-02: **partially superseded** — movement followup now posts the fine at evasion time (`registry-livestock-followups.ts:268-272`), so the prompt-note wording is stale for that path; no-Night-backstop gap remains.
