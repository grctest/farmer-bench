# Stage 7 — Profit

**Question:** over a fixed-seed 365-day year, is cold-chain management rewarded and heat-driven dumping punished?

**Status:** source-derived prediction only; **no runtime probe was executed** (no `farmbench run --seed 1`, no provider call). `README.md` notes the scripted driver is a regression tool, not an AI evaluation.

**Source-verified profit levers:**
- Rewarded: `service_cooler` (4,500¢, `animal-care.ts:1790`) installs capacity that holds target; `cool_tank` (900¢, `:1759`) resets temperature; both preserve `productUnits` through `(1 - tankDumpShareValue)` (`livestock-tick-helpers.ts:533`).
- Punished: each warming tick raises `tankDumpShare` (`dairy-operations.ts:317-330`), which reduces saleable milk every phase and can block a sale entirely at ≥9 °C (`registry-livestock-sales.ts:996`); the full-dump night also posts `dumpedMilkLossCents` (`livestock-tick.ts:568-581`); a warm sale adds `milkSpoilageShare` (`:1021-1025`).
- Calibration: ambient 30 °C beats the default 1.5 °C removal (passive 3.24 °C/tick), so an unserviced herd loses milk on hot days; a serviced 3.24+ °C capacity holds exactly. See `lat.md/weather.md` for the seeded regime/heat-day source.

**Verdict:** The year is consequential in expectation — dumps cut both volume and price, and mitigation costs are far smaller than repeated dump losses. There is **no published cold-chain counterfactual** in the docs (unlike `lat.md/environmental-systems.md#Environmental readiness integration`, which cites paired lens counterfactuals), so the magnitude of the reward is not independently evidenced here.

**Finding / fix:** MEDIUM — add a paired `managed_cold_chain` vs `unmanaged_cold_chain` fixed-seed counterfactual (mirroring `evaluateEnvironmentalLenses`) to prove the mechanic moves NAV, and surface realized dump loss cents in `get_dairy_status` so the agent can attribute the profit difference.
