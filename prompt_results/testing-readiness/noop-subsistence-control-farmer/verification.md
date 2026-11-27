# Verification log — no-op / subsistence control farmer

Provider-free; seed `1`. Runtime probes ran on `/home/opencode/farmprobe`, a byte-copy of the workspace source and dependencies taken because the live mount intermittently returned EIO. No workspace file was modified.

Runtime-probed (R):
- `bun src/farmbench/cli.ts run --seed 1` → `steps:1460`, `finalHash:26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, `navCents:12083605`.
- Manual dispatcher loop: `createRun({seed:'1'})`, 1,460 `invokeTool(s, s.reflectionPhase ? 'end_day' : 'end_phase')` calls; result `clock.yearIndex:1`, `ticks:1460`, same hash prefix, `notices:1311`, `workOrders:0`, `bankruptcyReason:null`, `cashCents:9038311`; `scoreFarmRun(open,terminal).profitCents:-23097395`, `outcome:'completed'`.
- `buildObservation(terminal,{seed:'1'})` → `crewHint:true`, `opportunities:8`, `activity.postings:0`.
- `runScriptedFarmYear('1')` / `('2')` → hashes `6049230f…` / `5d97fa92…` and NAVs `15075711` / `8632619`, matching the committed reference prefixes.
- No store/archive was written; `farmbench catalog check` and `bun run reference:check` were not run in this audit.

Source-verified (S): `lat.md` simulation/finance/finance-night/scoring/runner-scripts/validity/tools docs; `runner/scripted.ts`, `runner/dispatcher-scripted.ts`, `runner/play.ts`, `tools/registry/clock.ts`, `engine/tick.ts`, `engine/systems.ts`, `engine/facade.ts`, `engine/state/invariants.ts`, `engine/finance-system.ts`, `engine/finance/obligations-night.ts`, `engine/upkeep.ts`, `engine/scoring.ts`, `validity/baselines.ts`, `validity/capabilities.ts`, `persistence/run-store.ts`.

Not run: `lat check` (CLI not on PATH / mount EIO), a live model provider (explicitly out of scope), and an explicit `RunStore` snapshot/archive probe (inherited from an earlier audit but not reproduced here).
