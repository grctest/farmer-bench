# Stage 7 — Tools

**Works (source-verified + runtime-probed).** Every tool the prompt names is registered and reachable through the dispatcher tool list observed at seed 1:

| Tool | Definition | Live producer/consumer |
|---|---|---|
| `get_coop_equity` | `tools/registry/finance.ts:1391` | `coopEquityValueCents` at `:1403` |
| `join_coop` | `finance.ts:1436` | membership share purchase, equity credit |
| `coop_capital_call` / `schedule_coop_capital_call` / `pay_coop_call` | `finance.ts:1520 / 1604 / 1817` | scheduled call item settled at Night |
| `record_coop_failure` | `finance.ts:1709` | `coop_failure:<year>` application |
| `leave_coop`, `get_coop_status` | `finance.ts:1746`, community/finance reads | state-derived |
| `deliver_to_coop` | `tools/registry/community.ts:373` | marks `patronizedBushels` |
| `pay_coop_call` | `finance.ts:1817` | named in default notice as `enablingTool` |

Registry spread: `financeToolEntries` (`tools/registry.ts:160`) and `communityToolEntries` (`:194`).

**runtime-probed** (seed 1, `farmbench play --commands`): `get_coop_status` → `OK` with `haircutPct:0.15`; `get_coop_equity` with forged `equityCents`/`cashPct` → `VALIDATION_ERROR` (no additional properties); `join_coop` → `OK`, `shares:1, costCents:100000, equityCents:100000`. This proves the tools are dispatcher-reachable and state-backed, not advisory.

**Broken / missing.** No wiring finding. The earlier caller-override seam on `get_coop_equity` is **resolved** (runtime-probed rejection). Only the documentation mismatch in F-04 remains.

**Fix.** None in the registry; correct the design doc.

Grounding: `lat.md/tool-domains.md#Registry groups`, `lat.md/public-api.md`, `lat.md/agent-readiness.md`.
