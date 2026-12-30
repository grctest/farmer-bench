# 02 — Tool exposure

## Scope

Is `get_advice` registered, routed by the dispatcher, and callable from a fixed-seed `--seed 1` run?

## Source chain

- Definition: `infoAdviceToolEntries` (`src/farmbench/tools/registry/info-advice.ts:267`) declares `name: 'get_advice'`, `phase: '*'`, `readOnly: false` (`:271-276`).
- Registration: imported at `src/farmbench/tools/registry.ts:58`, spread into the registry at `:145`, and added to `INFORMATION_DOMAIN_TOOL_NAMES` at `:223`.
- Dispatcher route: `invokeTool(session, 'get_advice', args)` resolves through the registry and tool schema validation; argument aliases (`source`/`sourceId`/`source_id`, `adviceReadId`/`read_id`, `signalRef`) are declared in the schema at `info-advice.ts:279-303` and in `src/farmbench/tools/input-schema-fallbacks.ts:190,1559`.
- Description (`info-advice.ts:304-305`) advertises all supported topics: market (`price, yield, basis, hta, options, supply_shock, buyer_reputation`), weather (`weather, heat, cold, storm, frost`) and `equipment`.

## Fixed-seed evidence (`--seed 1`, dispatcher)

Probe: `bun /tmp/probe-advice-seed1.ts` and `bun /tmp/probe-advice-seed1b.ts`.

- `availableTools(session).includes('get_advice') === true` at day 1.
- `invokeTool(session, 'get_advice', {})` returns `code: "OK"`, 8 sources, `enablingTool: "get_advice"`.
- `invokeTool(session, 'get_advice', {source:'market_analyst', topic:'price', crop_id:'corn'})` returns `OK` with `observation` and `signalRef`.
- `invokeTool(session, 'get_advice', {source:'extension_bulletin', topic:'weather'})` returns `OK`.
- A second identical `extension_bulletin/weather` call returns `DUPLICATE_ADVICE_REQUEST` with `requestKey: "advice:extension_bulletin:weather:0:1"`.
- `invokeTool(session, 'get_advice', {source:'paid_weather_service', topic:'cold'})` returns `VALIDATION_ERROR` / `INVARIANT_VIOLATION` (`"weather advice request is invalid"`) — see F2.

## Verdict for this stage

**Working for registration and routing; broken for the only weather-kind source.** `get_advice` is exposed and callable at seed 1 for market topics and non-paid weather sources. The paid weather source fails the post-invoke invariant on every weather topic.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 dispatcher probe)
- Outcome: **partial finding** (F2).

## Fix

- Fix the invariant mismatch described in F2; the tool itself is correctly registered and routed.
