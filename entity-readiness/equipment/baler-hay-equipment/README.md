# Baler + hay equipment — agentic readiness audit (individual entity)

Entity: `baler_hay_equipment` ("Baler + hay equipment"). One narrow end-to-end audit of the baler package, not a whole-forage-enterprise audit. Work was source-first, read-only against source/tests/catalogs/config/`lat.md/`, and confined to this output folder. Runtime dispatcher probes were not authorized; no `bun test`, full check chain, or live provider was run.

## Bottom line

| Result | Verdict |
|---|---|
| Overall | **Partially functional** (source-verified; runtime not re-probed) |
| Technical support | **Partially functional** — catalog/acquisition, moisture gate, wear/service/repair, lay-up and auction are wired; several advertised mechanics are dead or miswired |
| Economic viability | **Not verifiable** — no authorized fixed-seed run; the committed scripted-year reference never buys or operates the baler |

Finding counts: **Critical 3 · High 5 · Medium 7 · Low 4** (19 total).

Top findings: BALER-001 (bale orders do not require the baler/75 hp floor), BALER-003 (no wet-bale combustion consequence), BALER-006 (cold exposure inflates resale/NAV), BALER-002 (contractor baling is a paid no-op), BALER-004 (field capacity is caller-controlled, not the 1.5 m catalog width).

## Stage index

| Stage | Document | Stage verdict |
|---|---|---|
| 1 — Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Partially functional |
| 2 — Work enabled and compatibility | `stage-02-work-enabled-compatibility.md` | Partially functional |
| 3 — Best and worst field conditions | `stage-03-field-conditions.md` | Partially functional |
| 4 — Settings, moisture and calibration | `stage-04-settings-moisture-calibration.md` | Partially functional |
| 5 — Operation, capacity, buffers and refuel | `stage-05-operation-capacity-refuel.md` | Partially functional |
| 6 — Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Partially functional |
| 7 — Repair and parts | `stage-07-repair-parts.md` | Partially functional |
| 8 — Winter lay-up and cold start | `stage-08-winter-layup-cold-start.md` | Partially functional |
| 9 — Interaction with the forage enterprise | `stage-09-forage-enterprise-loop.md` | Partially functional |
| 10 — Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional |
| 11 — Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional |
| 12 — Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (economics not verifiable) |

Each stage document contains an evidence matrix, the full tool/registry → handler → engine → Night → observation → ledger/scoring → invariant trace with exact `file:line` symbols, a seven-gate assessment, and its stage verdict.

## Supporting documents

- `findings-and-fixes.md` — ranked findings with exact fix symbols and positive/negative regression scenarios.
- `verification.md` — evidence policy, persona parameters, gate application, trace coverage and limitations.

## Evidence policy

`source-verified` = current `src/` read directly; `committed-artifact` = design docs/reference baselines (dated, not proof of current runtime); `runtime-probed` = none; all runtime-dependent claims marked **not re-probed**. Persona parameters recorded (seed 1 selected but not executed, `standard` ruleset, canonical opening, 365-day horizon) live in `verification.md`.
