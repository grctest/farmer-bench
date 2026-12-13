# Stage 2 - Tool exposure

Verdict: **works**. `get_advice` is registered, routed and callable in every
phase.

## What the stage promises

`get_advice` must be a real tool on the public surface, wired through the
dispatcher, not a helper that only exists in the engine.

## What the code does

- Definition: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
  (line 234) declares `name: 'get_advice'`, `domain: 'observe'`,
  `action: 'get_advice'`, `phase: '*'`, `readOnly: false` (lines 236-243).
- Registration: `src/farmbench/tools/registry.ts:144` spreads
  `infoAdviceToolEntries` into the ordered registry, so the dispatcher routes it
  by name like every other tool.
- The handler is a single `invoke` (line 273) that branches on
  `adviceReadId`/`read_id` (stale read), `signalRef` (delivered signal), then a
  source read or free guidance.
- Input schema: explicit in the entry (246-270), and the fallback tables add
  handler keys (`src/farmbench/tools/input-schema-fallbacks.ts:198`,
  `:1383`).
- Seed for the deterministic draw: `context.seed` from the dispatcher
  (`src/farmbench/runner/dispatcher.ts:630`), defaulting to `'farmbench'`
  (info-advice.ts:510-511).

## What works

- Phase `*` means the tool is callable in every phase of the four-phase clock.
- `readOnly: false` is honest: a paid read posts a ledger entry and consumes
  owner hours (627-692).
- Dedupe, funds and operator gates all run inside the handler (472-509).

## Notes

- Runtime callability is **not re-probed** (source-only audit); the registry
  wiring above is the static evidence.
