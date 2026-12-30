# 04 — Alternative paths when a capability is blocked

**Verdict: broken.** The readiness row type advertises `blockedCapabilities` and `alternatives`, but neither is ever populated. A blocked capability is only discovered after calling `husbandry_task` and reading the error envelope.

## Contract

- Prompt lens: "when a capability is blocked, does readiness name a usable alternative tool rather than a dead end?"
- `lat.md/tools.md#Observations` — "Alert, notice and opportunity hints [are normalised] so text-only agents never follow a phantom tool", and observations are the agent's perception surface.

## Source trace

Declared fields with **zero writers** anywhere in `src/farmbench` (confirmed by `rg`):

| Field | Declared at |
|---|---|
| `blockedCapabilities` | `src/farmbench/engine/observe.ts:2646` (crew), `:2853` (herd care), `:4775` (owner) |
| `alternatives` | `src/farmbench/engine/observe.ts:2647` (crew), `:2854` (herd care), `:4776` (owner) |

`rg -n "blockedCapabilities|alternatives" src/farmbench` returns only those type declarations (plus unrelated schema-code usages of the word "alternatives"); there is no assignment site in the whole engine, the registry or the runner.

What a blocked capability actually looks like: the failure is only produced **after the call**:

- missing/failed water system → `src/farmbench/tools/registry/animal-care.ts:440-445` returns
  `PREREQUISITE` with `enablingTool: 'repair_infrastructure_asset'`.
- no crew hours left → `:525-528` `enablingTool: 'assign_task'`.
- insufficient cash → `:564` `enablingTool: 'borrow_operating_line'`.
- unqualified/absent operator → `:475` `enablingTool: 'hire_worker'`.
- missing ration lot for a `feed` credit → `:582-587` `enablingTool: 'order_input'`.

Those are genuinely useful, live pointers (`repair_infrastructure_asset` is registered at `src/farmbench/tools/registry/infrastructure.ts:319`) — but they are reactive error payloads, not readiness.

## Runtime probe (`probes/probe-06-blocked-capability.seed1.out`)

Seed-1 state with the `water_system` structure removed:

```
readiness.herdCare[0] = {
  herdId: "H-001",
  due: ["feed_reserve_empty", "water_reserve_empty"],
  enablingTool: "husbandry_task",
  ... // no blockedCapabilities, no alternatives keys at all
}
husbandry_task({ herdId: "H-001", task: "water" })
  → { ok: false, code: "PREREQUISITE",
      data: { prerequisite: "water_system", enablingTool: "repair_infrastructure_asset" } }
```

So the agent cannot see the block before acting, and the row it does see still points at the chore
tool that will fail. There is no "alternative path" in the readiness view.

## Fix sketch

Populate the declared fields from live capability state (owner/crew availability, `water_system`
status, ration lot presence, worker skill/certification), name the concrete alternative tool(s)
from the same table the error envelope uses (`repair_infrastructure_asset`, `order_input`,
`hire_worker`, `assign_task`, `borrow_operating_line`), and drop the chore's `enablingTool` to the
alternative when the primary is blocked. At minimum, surface `waterSystemStatus(...)` on the row
so the water reason is not presented as directly actionable when the water system is absent/failed.
