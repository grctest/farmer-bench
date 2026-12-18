# Stage 3 — Pivot via real tools

**Question:** are `buy_livestock`, `manage_bees` (`establish`), `buy_machine` and
`buy_land` exposed, routed, and genuinely state-mutating — not no-ops or
notice-only results?

## Source trace (file#symbol + live caller chain)

All four tools are in the canonical registry
(`src/farmbench/tools/registry.ts#TOOL_REGISTRY`): `leasesToolEntries:177`,
`machineryToolEntries:189`, `livestockToolEntries:199`, `apiaryToolEntries:203`.
The dispatcher route is uniform:
`src/farmbench/runner/dispatcher.ts#invokeToolCore` resolves the tool by name,
enforces phase `M/A/E` (`dispatcher.ts:1242-1262`), prerequisite domain
(`dispatcher.ts:1264-1283`, using
`src/farmbench/engine/active-domains.ts#hasDomain`), bankruptcy
(`dispatcher.ts:1285-1294`), then calls `tool.invoke(session.run.state,
normalizedArgs, toolContext)` at `dispatcher.ts:1556`. The returned `state` is the
committed next state; rejections return the unchanged `state`.

| Tool | Definition | Invoke chain | State mutation |
|---|---|---|---|
| `buy_livestock` | `src/farmbench/tools/livestock/livestock.ts#tool:103-149` | `buyLivestock` (`registry-livestock.ts:3476-3545`) → `buyLivestockFromSales` (`registry-livestock-sales.ts:1812+`) | Appends a herd to `state.livestock`, posts a ledger entry, debits cash. `speciesId: 'bees'` is rejected with `USE_APIARY_TOOL` + `enablingTool: 'manage_bees action=establish'` (`registry-livestock-sales.ts:1828-1836`) — no generic activation path. |
| `manage_bees` `action=establish` | `src/farmbench/tools/livestock/apiary.ts#tool:42-51` | `manageBees` (`registry-livestock-bees.ts:357+`) → `manageBeesCore` (`registry-livestock-bees.ts:250-355`) | Appends a colony to `state.apiary`, posts `apiary`/`cash` ledger entry, debits cash, records colony high-water (`registry-livestock-bees.ts:303-354`). |
| `buy_machine` | `src/farmbench/tools/registry/machinery.ts#tool:828-837` | inline `invoke` (`machinery.ts:837-1190+`) | Builds a machine record and pushes it to `state.machinery.machines`, posts ledger/financing (`machinery.ts:1165+`). Lead-time, tier, duplicate, and horizon gates all return explicit codes. |
| `buy_land` | `src/farmbench/tools/registry/leases.ts#tool:767-776` | inline `invoke` (`leases.ts:801-969+`) | Appends an owned parcel to `state.land.parcels` and a field, posts `land/cash/term_loan` ledger lines, records purchase basis, updates finance (`leases.ts:893-969`). |

A repo-wide grep for `activate_enterprise` / `enable_domain` / `activate_domain`
returns no matches: there is **no generic enterprise-activation tool**, exactly as
the scope guardrail expects. The four concrete purchases are the only pivot
surface.

## What works

- Every pivot action has a registered tool, a dispatcher route, and an immutable
  state return with a real ledger posting. None is notice-only.
- Failure modes are explicit and machine-readable (`INSUFFICIENT_FUNDS`,
  `CAPACITY_EXCEEDED`, `UNKNOWN_EQUIPMENT`, `UNKNOWN_PARCEL`,
  `LEAD_TIME_EXCEEDS_HORIZON`, etc.), many with `enablingTool` hints.
- `buy_livestock` and `manage_bees` are mutually non-overlapping (bees go through
  the apiary tool), so livestock and bee domains are established by distinct
  concrete purchases.

## What is broken or missing for an agent

- `buy_land` is live and valuable but its effect is **invisible to domain growth**
  (F2): land has no row in `activeDomains`/`domainCapabilityMap`, so an agent
  cannot confirm the land leg of the pivot through the observation's domain or
  capability fields. It can only be inferred from NAV/parcel reads.
- Lead-time kit (`buy_machine`) can be refused with `LEAD_TIME_EXCEEDS_HORIZON`
  (`machinery.ts:970-985`) late in the season; the pivot is still possible with a
  used listing (`used: true`, `machinery.ts:866-876`), which the description
  discloses. No defect — noted so the persona's mid-season timing is realistic.

**Fix:** F2 in [findings-and-fixes.md](findings-and-fixes.md).

**Evidence:** source-verified; no tool invocation tests or dispatcher probe were
run (operator constraint).
