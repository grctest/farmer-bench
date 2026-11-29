# Audit: worker-heat-safety farmer — audit index (re-run against current source)

**Lens:** Live temperature, fatigue, PPE and certifications reach real injury rates, incident records and cash rather than advisory readouts.

**Verdict:** Hazard maths and the Night injury/comp-claim path are live and the gate rejects uncertified work. 4 open findings (1 medium, 3 low); three prior findings (night weather source, status PPE factor, incident under-booking) are now fixed.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. Every file in this folder was fully rewritten; stale prior content was replaced. Every claimed gap was re-checked and only gaps that still reproduce are listed as open; items that no longer reproduce are in the resolved table of `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at working tree `b170effb`.
- `[runtime-probed]` — pure-function probe with `node --experimental-strip-types` against current `src/` (no live model provider, no state writes).
- `[committed-artifact]` — design intent read from `lat.md/*.md` (non-test) and root `README.md`, both read only.

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Certifications, coverage, incidents and enabling tools are readable; heat source can mislead. |
| Stage 2 — Heat response | Works | A live maximum above 32 C raises the heat factor and multiplies the Night injury rate. |
| Stage 3 — Strain and mitigation | Partial | 6h threshold, PPE clamp and fatigue uplift are live; certified strain mitigation is 25%, not 50%. |
| Stage 4 — Assignment gate | Works | evaluateWorkSafety blocks uncertified spray/equipment/haul assignments with specific codes. |
| Stage 5 — Outcome | Partial | Incidents post real cash with payable deferral; owner capability is a separate seam. |

## Design docs consulted

`lat.md/environmental-systems.md#Worker safety`, `lat.md/weather.md#Daily weather`/`#Work windows`, `lat.md/compliance-trade.md#Employment compliance and PPE`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/tool-catalog.md#Machinery and labor`, plus root `README.md`. [committed-artifact]

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-heat-response.md` — Stage 2 — Heat response.
- `stage-3-strain-and-mitigation.md` — Stage 3 — Strain and mitigation.
- `stage-4-assignment-gate.md` — Stage 4 — Assignment gate.
- `stage-5-outcome.md` — Stage 5 — Outcome.
- `findings-and-fixes.md` — severity-ranked open findings, exact file/symbol fixes, and re-verified resolved items.

## Bottom line

- **Works:** heat factor >32 C, 6h strain threshold, PPE clamp, certified halving of incident rate, assignment gate, and real 5,000-cent incident loss with payable deferral.
- **Broken/missing:** status heat is raw generator weather, owner capability is decoupled from worker heat, certified strain mitigation is 0.75 not 0.5, and status names only `buy_ppe`.
- **Resolved since prior run:** night roll now uses `weatherForRunDay`; status uses `ppeStatus(state).factor`; incident cost defers unpaid balance to `accounts_payable`.
