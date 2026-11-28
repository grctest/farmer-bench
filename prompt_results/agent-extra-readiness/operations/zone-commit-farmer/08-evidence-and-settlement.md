# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent running a 365-day season through public tools with `--seed 1`, completing zones, watching the multiplied field effect after each commit, and retrying a completion to test idempotency.

## Probes executed in this run
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019.ts` with `createRun({seed:'1'})` → `createSession` → `invokeTool('get_action_capacity')` → `invokeTool('get_action_capacity',{dry_run:true})`. Confirmed `get_grid_status` and `get_action_capacity` are advertised, dry-run preview returns `dryRun:true, stateChanged:false` and an unchanged state hash for a read-only tool.
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019b.ts` with `borrow_operating_line({amountCents:5000,dry_run:true})` → `stateChanged:true`, live state hash unchanged.
- No `--seed 1` *realism_v1* dispatcher run was performed: standard runs carry no zones, so zone-specific stages rest on source-verified live-caller chains, not runtime observation.

## Settlement summary
Composition and idempotency are real math in the live caller chain, not cosmetic. The agent-visible multiplier/spatial-health delta is absent. No live model provider was invoked (no operator authorization).

## What remains unverified
No full 365-day `--driver scripted_farm_year` replay was treated as evidence for this narrow lens. Where a stage lists no probe, it is source-verified only. All findings cite a `path:symbol` pair with its live-caller chain.
