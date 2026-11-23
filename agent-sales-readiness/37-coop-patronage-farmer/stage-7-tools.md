# Stage 7 — Tools

The question is whether the co-op actions are exposed through the public dispatcher and can actually be called with the right arguments. **Yes:** all co-op tools are registered, phase-gated and reachable, and their arguments survive schema generation — including the two tools with no per-tool fallback entry. Sale-side caller prices are rejected or ignored in favour of engine quotes, so patronage eligibility cannot be inflated by a caller price. There is, however, no co-op-specific delivery tool and one pair of reads shares an `action` label.

## What works

- `financeToolEntries` (`src/farmbench/tools/registry/finance.ts:138`) contains `get_coop_equity` (`:1263`), `join_coop` (`:1302`), `coop_capital_call` (`:1372`), `schedule_coop_capital_call` (`:1460`), `record_coop_failure` (`:1565`) and `leave_coop` (`:1602`); `observeToolEntries` contains `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1219`). Both arrays are spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:110,142`. [[lat.md/tool-catalog#Money and risk]]
- Mutations are interactive-phase only (`phase: 'M/A/E'`, e.g. `finance.ts:1305,1375,1463,1568,1605`) and the reads are `phase: '*'` (`finance.ts:1266`, `tools/registry/observe.ts:1222`), consistent with the dispatcher's phase gate (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, [[lat.md/simulation#Phase clock]]).
- Generated schemas expose the needed arguments: `shares` for `join_coop`, `callPct`/`call` for `coop_capital_call`, `equityCents`/`haircutPct` for `get_coop_equity` are per-tool entries in `src/farmbench/tools/input-schema-fallbacks.json`, and `schedule_coop_capital_call` and `record_coop_failure` have no entry but inherit `callPct`, `shares`, `dueDay` and `dueYearIndex` from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:251-373`) via `fallbackArgKeysFor` (`:376-383`) and `fallbackInputSchema` (`src/farmbench/tools/registry.ts:234-247`). [[lat.md/tool-domains#Schema fallbacks]]
- Dispatcher reachability is demonstrated for the tool subset in `tests/unit/tools/wave-c-coop.test.ts:196-205,245`: `invokeTool(session,'join_coop',{shares:2})`, `invokeTool(...,'schedule_coop_capital_call',{callPct:0.1})` and `invokeTool(...,'record_coop_failure',{})` all return `OK`.
- **Caller prices are rejected on the sale path that feeds patronage.** `sell_spot` rejects any `priceCents` argument with `INVALID_SALE`/`spot price is engine-controlled` (`src/farmbench/tools/registry/markets.ts:185-194`) and derives the quote from market state (`:201-210`); `settle_elevator` records a caller `priceCentsPerBu` under `ignoredArgs` while using `settledPricing.priceCentsPerUnit` (`src/farmbench/tools/registry/logistics.ts:624,764,974-975`), and negotiated sales ignore caller prices at `src/farmbench/tools/registry/advanced-systems.ts:528,565-567`. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **No co-op delivery action.** A repository search finds no `deliver_to_coop` or co-op-specific sale tool; the co-op tools are only membership/equity/call/failure/read. The persona's "deliver grain to the co-op" step is modelled implicitly as an ordinary `sell_spot` whose `crop_sales` posting later feeds `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:31-36`), so the agent gets no co-op-branded action, quote or confirmation of eligible volume. [[lat.md/marketing-channels]]
- **Duplicate action label.** `get_coop_equity` and `get_coop_status` both declare `action: 'get_coop'` (`finance.ts:1265`, `tools/registry/observe.ts:1221`). `findTool` resolves by `name` (`src/farmbench/tools/registry.ts#findTool`), so dispatch is unambiguous today, but the two reads can disagree when a caller overrides the haircut on the first (Stage 3).
- `record_coop_failure` accepts no caller evidence at all (`finance.ts:1571`) — any member can declare a failure, with no engine roll or state precondition beyond membership. [[lat.md/tool-domains#Result codes]]

## How to fix

- Add a `deliver_to_coop` tool (or a `channel: 'coop'` option on `sell_spot`) that posts an identifiable co-op sale and returns the exact eligible volume that will feed `patronageNight`; include an enabling-tool opportunity in `buildObservation`.
- Give the two reads distinct `action` values (`get_coop_equity` vs `get_coop_status`) and align them to the same state-derived valuation.
- Gate `record_coop_failure` on a published failure event/seed roll rather than an unconditional member call, or rename it to `plan_coop_failure` so it is clearly a scenario control.

## Evidence

Source-verified: `finance.ts:138,1263-1297,1302,1372,1460,1565,1602`; `tools/registry/observe.ts:1219-1244`; `registry.ts:110,142,234-247`; `input-schema-fallbacks.ts:251-373,376-383`; `input-schema-fallbacks.json` tool entries; `wave-c-coop.test.ts:196-205,245`; `markets.ts:185-210`; `logistics.ts:624,764,974-975`; `advanced-systems.ts:528,565-567`. Probe note: seed-1 no-op dispatcher probe completed 1460 ticks but invoked no co-op tool; see folder README.
