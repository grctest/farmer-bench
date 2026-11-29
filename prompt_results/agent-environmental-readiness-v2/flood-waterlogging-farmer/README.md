# Flood waterlogging farmer — audit index (re-run)

Audit of ponding, trafficability, drainage and flood-playbook recovery through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-drainage-and-trafficability-orientation.md](stage-1-drainage-and-trafficability-orientation.md) | Drainage and trafficability | Works; proxy gaps |
| [stage-2-rainfall-ponding.md](stage-2-rainfall-ponding.md) | Rainfall ponding | Works; partly invisible |
| [stage-3-tile-drainage-relief-and-field-reopening.md](stage-3-tile-drainage-relief-and-field-reopening.md) | Drainage relief and reopening | Works; hours gap |
| [stage-4-flood-incident-playbook-response.md](stage-4-flood-incident-playbook-response.md) | Flood playbook response | Works |
| [stage-5-replant-or-write-off.md](stage-5-replant-or-write-off.md) | Replant or write-off | Partial |
| [stage-6-profit.md](stage-6-profit.md) | Profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 5 current findings |

**Overall verdict:** PARTIAL — ponding, drowning, drainage and playbooks are live, but pond-depth reads for undrained fields and the calibrated major-flood band are not wired into the agent-visible/settled path. Three former findings are fixed or partially fixed. Evidence: [S] source-verified, [R] runtime-probed, [A] committed-artifact. No provider invoked; nothing outside this folder written.
