# Extreme-events / compound-disaster crisis farmer — testing readiness

Persona: run a season with extreme packs and a compound-disaster campaign, respond to every incident before its deadline, file aid/insurance with documents, and verify response quality is scored. Seed `1`, provider-free.

Docs consulted: `lat.md/events-markets.md#Events`, `#Event magnitude and breadth`, `lat.md/weather.md#Compound disaster campaigns`, `#Work windows`, `lat.md/runner-scripts.md#Emergency response playbooks`, `#Stress packs and scenario families`, `lat.md/information-programs.md#Programs`, `lat.md/scoring.md`, `lat.md/crops.md#Planting timing and weather losses`, plus other non-test `lat.md/*.md` (headings pass) and `README.md`.

Evidence labels: **S** source-verified; **R** runtime-probed seed 1 on a source copy; **STALE** earlier audit claim contradicted by current code.

Area docs: `event-lifecycle.md`, `work-windows.md`, `incidents.md`, `aid-insurance.md`, `damage-math.md`, `scoring.md`, `survival.md`; ranking in `findings-and-fixes.md`; probes in `verification.md`.

Verdict: catalog events, calibrated extremes and scripted compound campaigns are now reachable, and event→incident handoff exists. Two core contract gaps remain: `stageForTick` produces no advance notices, and `scoreEventResponse` is still an orphan never folded into scoring.
