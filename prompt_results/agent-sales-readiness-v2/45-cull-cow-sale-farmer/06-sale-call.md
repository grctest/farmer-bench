# Stage 6 - Sale call

Question: call `sellLivestock` through the dispatcher; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.

Docs read: `lat.md/tools.md` (Tool registry; Dispatcher sessions; Tool contracts and perception), `lat.md/tool-domains.md` (Result codes; Dry run), `lat.md/tool-plumbing.md` (Livestock sales and processing), `lat.md/error-model.md` (Tool result codes).

## Live caller chain (source-verified)

`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81, name `manage_livestock`, phase `M/A/E`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`)
-> `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `availableToolsForState`
-> `src/farmbench/runner/dispatcher.ts#invokeTool` (line 944) -> `invokeToolCore` guards (`ROUND_BUDGET -> PAYLOAD_TOO_LARGE -> UNKNOWN_TOOL -> TOOL_NOT_AVAILABLE -> BANKRUPT -> PHASE_NOT_ALLOWED -> LIMIT_REACHED`) -> `validateToolArgs`
-> `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (251) -> `LIVESTOCK_ACTION_HANDLERS.sell` (3638) -> `sellLivestock` (2720).

The second public outlet is `src/farmbench/tools/registry/animal-care.ts` `cull_livestock` (order 92, same phase/availability/prerequisite, handler at 988).

## What works (runtime-probed, seed 1)

- **Caller price is rejected.** `manage_livestock {action:'sell', herdId:'H-001', head:1, priceCentsPerHead:9_999_999}` returned `priceCentsPerHead: 124` - identical to the unpriced call - with `ignoredArgs: ['priceCentsPerHead']`. `sellLivestock` reads the value only to build `ignoredPriceArgs` (2742-2752). `cull_livestock` did the same: `ignoredArgs: ['priceCentsPerHead','transportCondition','transportHours']`.
- **The call settles through the dispatcher.** The envelope carried a new `stateHash`, and `session.run.state.finance.cashCents` rose by exactly the reported net (118 cents; cull 116).
- **Head and animal ids are validated.** `head <= 0`, `head > herd.head`, non-integer head -> `VALIDATION_ERROR`; `rawIds.length !== head` -> `VALIDATION_ERROR`; unknown ids -> `ANIMAL_NOT_FOUND`; dead ids -> `DEADSTOCK_NOT_SALEABLE`.
- **Both tools are phase-gated and dry-run capable** (livestock is in `DRY_RUN_DOMAINS`, `tool-domains.md`), so a plan can be previewed without a commit.
- Both are hidden until a livestock domain exists (`registry.ts#LIVESTOCK_ONLY_TOOLS` does not include these two, but `available` requires `state.livestock.length > 0`; the opening farm has one herd).

## What is broken or missing for an AI agent

1. **Two public cull outlets with one name space.** `manage_livestock action:sell` and `cull_livestock` take overlapping arguments (`head`/`headCount`, `priceCentsPerHead`, `transport*`) but settle different prices (Stage 3). The schema for `cull_livestock` advertises `priceCentsPerHead`, `priceCentsPerKg`, `transport`, `transportCondition`, `transportHours` (`src/farmbench/tools/input-schema-fallbacks.json`) although the handler reads none of them for economics. The ignored-args policy makes that honest on the wire (`ignoredArgs`), but it still invites the agent to believe it is steering the sale.
2. **The reported `priceCentsPerHead` is gross.** On the standard/4h sale the envelope says `priceCentsPerHead: 124` while `netRevenueCents: 118` (transport shrink applied). An agent that budgets `head x price` overstates proceeds by up to 29%.
3. **No `enablingTool` on the caller-price echo.** The result reports `ignoredArgs` but not which tool/argument *would* price the sale (the answer is: none - the engine does), so a text-only agent may retry with another price spelling.
4. **No counterparty.** The optional `counterpartyId` is only stamped on the movement row (2941-2943); no negotiation or contract is consulted, which matches the no-counterparty lens but means `counterpartyId` is an observational label, not a priced term.
5. `MANAGE_LIVESTOCK_ACTIONS` advertises 31 actions; `sell` and the other table actions share one fallback schema, so the provider surface cannot tell an agent which arguments are honoured per action.

## How to fix

- Publish per-action argument lists (or action-scoped schemas) for `manage_livestock` and `cull_livestock`, and drop the price/transport keys from `cull_livestock`'s advertised surface if they are never honoured.
- Return `priceCentsPerHead` (gross), `transportMultiplier`, `welfareMultiplier` and `netCentsPerHead` as separate fields.
- Add an `enablingTool`/`note` to `ignoredArgs` echoes: "engine prices this sale; no caller price is accepted".

## Evidence

- source-verified: `livestock.ts#livestockToolEntries`; `registry.ts#LIVESTOCK_ONLY_TOOLS`/`availableToolsForState`; `dispatcher.ts#invokeTool`/`invokeToolCore`; `registry-livestock.ts#manageLivestock`/`sellLivestock`; `animal-care.ts` `cull_livestock`; `input-schema-fallbacks.json` (`manage_livestock`, `cull_livestock`).
- runtime-probed (P1, seed 1): priced and unpriced sells both returned 124 with `ignoredArgs: ['priceCentsPerHead']`; `cull_livestock` echoed its price and transport args.
