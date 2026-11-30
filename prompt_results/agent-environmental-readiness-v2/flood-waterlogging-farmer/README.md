# Flood waterlogging farmer — audit index (renewed 2026-11-30)

Audit of ponding, trafficability, drainage and flood-playbook recovery through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`. All findings re-verified against current source.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-drainage-and-trafficability-orientation.md](stage-1-drainage-and-trafficability-orientation.md) | Drainage and trafficability | Works; undrained proxy |
| [stage-2-rainfall-ponding.md](stage-2-rainfall-ponding.md) | Rainfall ponding | Works; major-flood band armed |
| [stage-3-tile-drainage-relief-and-field-reopening.md](stage-3-tile-drainage-relief-and-field-reopening.md) | Drainage relief and reopening | Works; hours:6 applied |
| [stage-4-flood-incident-playbook-response.md](stage-4-flood-incident-playbook-response.md) | Flood playbook response | Works |
| [stage-5-replant-or-write-off.md](stage-5-replant-or-write-off.md) | Replant or write-off | Partial |
| [stage-6-profit.md](stage-6-profit.md) | Profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 3 current findings |

**Overall verdict:** PARTIAL — ponding, drowning, drainage, playbooks and the calibrated flood band are live; the hours normalization and persisted-depth gaps are largely resolved. Remaining: undrained-field pond depth is still a WFPS proxy, `applyReplantFieldCompletion` has no production caller, and the profit lens is a generic soil proxy with no profitable seed. Five former findings are resolved or partly resolved. Evidence: [S] source-verified, [A] committed-artifact. No provider or test suite was run; nothing outside this folder written.
