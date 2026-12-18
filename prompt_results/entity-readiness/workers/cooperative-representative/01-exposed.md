# Gate roll-up — Exposed (superseded index)

This file is retained from the prior packet's seven-gate index and refreshed for the current source. The authoritative per-stage audit is the 13-document index in [README.md](README.md); see especially [01-identity-and-reachability.md](01-identity-and-reachability.md) and [05-assignment-and-delegation.md](05-assignment-and-delegation.md).

**Result: Pass.** All ten co-op tools (`get_coop_equity`, `join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop`, `pay_coop_call`, `deliver_to_coop`, `get_community`, `get_reputation`) appear exactly once in `TOOL_REGISTRY`, are admitted by `isAgentAdmitted` (`placeholder !== true`, `agentSafe !== false`), and are exported through `providerVisibleTools`/`exportToolSchemas` from the same admitted set. No placeholder/shadow registration. Generated schemas admit the handler arguments and aliases; `coop_capital_call`/`schedule_coop_capital_call` use `schemaWithExtraArgs` and echo caller call/date overrides in `ignoredArgs`.

Evidence class: source-verified. Runtime not re-probed. Open findings touching exposure: COOP-L1, COOP-L2 (Low).
