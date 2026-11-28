# Evidence and settlement

**Audit lens:** night asset effects farmer  
**Stage verdict:** Gap — no seeded automation evidence  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt section 3.8 requires a fixed-seed year showing one effect and one wear charge per Night in settled state.

## What I checked against current source

- Runtime probe re-run: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605, hash `26d5020f…`; noop driver buys no assets (runtime-probed).
- All once-per-Night evidence in this audit is source-traced through `runNightAutomations`/`executeAutomationAsset`, not settled-season telemetry (source-verified).

## Verdict

Gap — no seeded automation evidence.

## Related findings

F2
