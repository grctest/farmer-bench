# Verification log — contractor-only capacity-guard farmer

All probes were provider-free with seed `1`. Runtime work used a byte-copy of the workspace `src/` + `node_modules` at `/home/opencode/farmprobe` because the live workspace mount intermittently returned `EIO`; every probed file was copied from the workspace before execution. No live model provider was called, and no workspace source/fixture was modified.

Runtime-probed (R):
- `bun src/farmbench/cli.ts run --seed 1` from the copy → `{"seed":"1","steps":1460,"finalHash":"26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf","navCents":12083605}`.
- Dispatcher no-op season loop (`end_phase`/`end_day`, 1,460 ticks) → same hash prefix `26d5020f…`, `bankruptcyReason:null`, `scoreFarmRun(open,terminal).profitCents:-23097395`, `cashCents:9038311`.
- `get_contractor_market` → 9 services × 9 weeks; values quoted in `quote-and-book.md`.
- `get_contractor_rate({service:'till',weekIndex:0})` → `2589¢`; `get_action_capacity` → `crew:1, machines:10, trucks:1, schedulableCrew:1`.
- `hire_contractor` three bookings (combine_harvest days 8–15, 10–17, 16–23) → all `OK`; overlaps recorded; `cancel_contractor_booking` on the first → `penaltyCents:35000`, cash delta −35,000¢, item removed; repeat cancel → `UNKNOWN_BOOKING`.
- `runScriptedFarmYear('1'|'2')` → hashes `6049230f…` / `5d97fa92…`, matching `docs/reference/scripted-year-baseline.json`; seed-1 `navCents:15075711`.
- `verifyArchive` / provider checks were not exercised; no snapshots were written to the workspace.

Source-verified (S): all cited `lat.md` docs and the symbols in `src/farmbench/engine/contractor-capacity.ts`, `tools/registry/machinery.ts`, `tools/registry/markets.ts`, `engine/scheduler/capacity.ts`, `engine/scheduler/index.ts`, `engine/coop-system.ts`, `engine/labor-system.ts`, `engine/reputation.ts`, `engine/community.ts`, `tools/registry/community.ts`, `engine/observe.ts`, `runner/dispatcher.ts`, `tools/tool-codes.ts`.

Not run / blockers:
- A true zero-machine (all `machinery.machines=[]`) end-to-end season was not executed; the zero-machine conclusions are source-traced and labelled S, not R.
- `lat check` could not be run: the `lat` CLI is not on PATH and the workspace mount intermittently returns EIO; no `lat.md/` file was edited by this audit.
