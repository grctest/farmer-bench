# Prompt: The herd-escape-on-the-road farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: cattle or livestock escape onto a road, the farmer must contain/recover them, deal with neighbours and possible injury or liability, and repair the fence before it happens again**. The purpose is to find out whether the animal-escape incident works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-scripts.md#Emergency response playbooks` — incident kinds, actions, deadlines and losses.
- `lat.md/livestock-systems.md#Housing and grazing` — herd confinement, fencing and escape risk.
- `lat.md/community-welfare.md#Animal care` — welfare and neighbour standing.
- `lat.md/land-water.md#Farm security` — fences and farm controls where relevant.
- `lat.md/finance.md#Ledger` — recovery costs and any liability.

From these documents first, understand what triggers an escape incident, what actions recover it, and what consequence an overdue escape carries.

## 2. Adopt the perspective of an AI agent farmer facing a loose herd

Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Open or encounter an escape incident, respond with the available actions (recover, contain, notify), handle the neighbour/road consequences, repair the fence, and verify the herd returns to a normal, saleable state.

## 3. Trace the multi-day loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real incident/ledger/herd effect, not a notice-only result):

1. **Orientation** — do observations and herd status expose the escape incident, its deadline and the next enabling tool?
2. **Incident opening** — does `open_incident` (or the triggering event) create a real escape record with the documented severity and deadline?
3. **Response actions** — do `respond_to_incident` actions (`recover`, etc.) charge the documented cost, mark containment and prevent repeat charging?
4. **Animal state** — does the escaped herd's health/welfare and location change during the incident, and does an overdue escape incur the documented loss?
5. **Fence / prevention** — is the escape linked to a fence condition or gap that the farmer can inspect and repair?
6. **Neighbour / security** — does an escape affect neighbour standing or trigger a notice, and can the farmer mitigate it?
7. **Deadline** — does the incident escalate/charge if the response is missed, as documented?
8. **Resolution** — after containment, is the herd saleable/moveable and the incident closed with an auditable record?
9. **Once-only** — repeating a response or clearing the incident does not double-charge or re-open the loss.
10. **Evidence** — does a fixed-seed escape exercise show the incident/response/repair sequence, or is the playbook cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the escape playbook is wired and the herd/fence state is real. Specifically verify:

- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`, `#openIncident`, `#respondToIncident`, `#advanceIncidentsNight`, `#incidentAlerts`
- `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` (`open_incident`, `respond_to_incident`, `get_incident_status`)
- `src/farmbench/engine/livestock-husbandry.ts` / `livestock-tick.ts` — movement/confinement effects on herded animals
- `src/farmbench/engine/community.ts` — neighbour standing and security reaction
- Confirm an escape that is not contained produces the documented loss and that recovery actions post once.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the escape incident and the recovery/welfare/fence consequences. Do not audit unrelated emergency playbooks beyond what the incident touches. Do not weaken a containment or loss gate; report the gap instead. Expected losing an animal or paying a fine is a successful outcome; a free escape is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/herd-escape-on-the-road/` under `prompt_results/`. Within it create markdown documents mapping each stage of the escape incident, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed escape exercise showing the observed result.
