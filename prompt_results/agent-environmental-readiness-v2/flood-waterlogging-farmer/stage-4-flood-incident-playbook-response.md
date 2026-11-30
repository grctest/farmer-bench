# Stage 4 — Flood incident playbook response

Emergency playbooks must be exposed and change state.

## What works
`INCIDENT_PLAYBOOKS.flood` (`src/farmbench/engine/emergency-response.ts:29-40`) defines flood actions; `replant_field` is an action id (`:138`), and `move_machinery`/`sandbag` set `floodSafe`/`floodProtected` on real assets (`:176-192`). `respond_to_incident` is a registered tool and posts costs and asset effects. Calendar events carry `EVENT_MAGNITUDES.flood` (`events-breadth.ts:26`).

## What is broken or missing for an agent
`respondToIncident` does not itself restore a drowned stand; it protects assets and charges cost. Stand recovery still requires the ordinary `plant` work order, and there is no named `replant_field` mutation tool (a runtime tool-inventory probe confirmed absence).

## Fix
Add a `replant_field` work-order alias gated on `stage:'failed'` or document the standard path (`findings-and-fixes.md#F5`).

## Evidence
[S] source-verified, [R] runtime-probed (tool inventory). `lat.md/environmental-systems#Environmental readiness integration` is the design basis.

## Renewal (current source)

Stage is functional for asset protection: `INCIDENT_PLAYBOOKS.flood` and `respond_to_incident` post real costs and set `floodSafe`/`floodProtected` (`emergency-response.ts:176-192`). Stand restoration still needs the ordinary plant work order; the dedicated replant mutation gap is F2.
