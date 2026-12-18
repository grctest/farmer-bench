# Gate roll-up — Exposed

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, 365-day/4-phase horizon. Source-only; not re-probed. This is a roll-up of the 13 stage documents, not an additional stage.

## Result: Pass

| Check | Result | Evidence |
|---|---|---|
| Exactly one registry entry per tool | Pass | `tools/registry/community.ts` lines 423 (`get_reputation`), 492 (`get_community`), 881 (`trade_with_neighbour`), 1386 (`donate`); `registry.ts#TOOL_BY_NAME` throws on duplicates |
| Correct phase/domain | Pass | reads phase `'*'`; `donate`/`trade_with_neighbour` `M/A/E`, domain `community` |
| Provider-visible | Pass | no `placeholder`/`agentSafe:false`; `registry.ts#providerVisibleTools`/`#exportToolSchemas` admit them |
| Schema admits handler actions/aliases | Partial | `productId`/`product_id` advertised for `donate` but not read — FB-M1 |
| No placeholder/shadow registration | Pass | `communityElevatorSlotEntry` is a navigation alias to the foundation entry, not a clone |
| Food bank not aliased to a sale channel | Pass | `DONATION_COUNTERPARTY_KINDS` vs `TRADE_COUNTERPARTY_KINDS`; FB-L1 documents the premise mismatch |

## Trace summary

- Registry: `src/farmbench/tools/registry/community.ts#communityToolEntries` (orders 83/84/85/87).
- Schema: `src/farmbench/tools/input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS.donate` (46–62), `#COMMON_TOOL_ARG_KEYS` (1264–1268); `registry.ts#REQUIRED_TOOL_ARGS.donate` (494).
- Normalization: `registry-types.ts#normalizeToolArgKeys` maps `product_id → productId`, but the handler reads only `product` (FB-M1).
- Evidence matrix: see [01-identity-and-reachability.md](01-identity-and-reachability.md) and [02-conditions-and-assignment.md](02-conditions-and-assignment.md).

## Findings

FB-M1 (High), FB-L1 (Low). Exact fixes in [findings-and-fixes.md](findings-and-fixes.md).
