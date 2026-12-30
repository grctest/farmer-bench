# Prompt: The flood waterlogging farmer

Audit of `prompts/environmental-prompts/06-flood-waterlogging-farmer.md` against the current tree on 2026-12-28. This is a full re-derivation: design docs read, source symbols verified, and fixed-seed dispatcher probes executed through the public tool surface.

## Verdict

**Ready — the flood/drainage loop is live, reachable and settled end-to-end.**

- **Technical support:** the flood/drainage loop is exposed and functional through the public tool surface. `install_tile`, `get_drainage_risk`, `get_drainage_status`, `repair_tile`, `get_field_status`, `manage_work_windows`, `open_incident`, `respond_to_incident`, `get_incident_status`, `get_replant_advice`, and `protect_flood_assets` are all registered and reachable. Tile installation debits real cash and changes drainage; flood events remove trafficability and drown young stands; the flood playbook mutates assets and field water and posts real costs; the replant-squeeze playbook restores a failed stand and clears stale death markers.
- **Economic result:** **implemented and verified at the targeted-test level.** A fixed-seed year can now exercise the loop via the `floodScenario` run-config arm (or a natural flooding seed such as seed 12), the calibrated major-flood duration and `lowlandYieldLoss` band are wired into live settlement, ponding gates field work, and `pump` mutates water state. Full 365-day dispatcher wall-clock runs remain a benchmark cost (~40 min/year), so end-to-end economic proof uses targeted multi-day probes and the single targeted test file.
- **Remediation (2026-12-30):** all High, Medium and Low findings in `findings-and-fixes.md` are recorded in its Implementation status table; `M-4` and `L-4` were verified already resolved in the current tree.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `src` symbol anchors (6 prompt anchors + new/renamed) | all present | `source-verified` |
| Cited source files (8) | all present | `source-verified` |
| `lat.md` references (6) | all resolved | `source-verified` |
| Tools exposed in seed-1 session | 14 flood/drainage/incident tools | `runtime-probed` |
| Tile install (cost, cash debit, 12 mm/day effective) | works | `runtime-probed` |
| Drainage and pond-depth effect (`dailyTileDrainageMm`, `pondDepthMmForField`) | works | `runtime-probed` |
| Flood event blocks trafficability | works | `runtime-probed` |
| Flood drowns young stand (`deathCause: drown`) | works | `runtime-probed` |
| Flood playbook `move_machinery` / `sandbag` | state mutations, priced | `runtime-probed` |
| Flood playbook `pump` | lowers pond depth and soil water, returns `affectedFieldIds` | `runtime-probed` / `implemented` |
| Replant-squeeze playbook | stand reset, seed consumed, `deathCause` cleared, per-field targeting | `runtime-probed` / `implemented` |
| Seed-1 365-day flood reachability | natural seed 1 = 0; `floodScenario` arms a guaranteed fixed-seed flood | `runtime-probed` / `implemented` |
| Major-flood calibrated band in live settlement | duration + `lowlandYieldLoss` wired | `implemented` |
| `applyReplantFieldCompletion` production caller | verified `manage_water_ops action:replant` | `source-verified` |
| Fixed-seed 365-day profitability | targeted test suite only (~40 min/year full run per bench metadata) | `targeted-tests` |

Runtime probe scripts live under `/tmp/flood-probes/` (not committed). They used `createRun({ seed: '1' })`, `createSession`, and `invokeTool` from the real dispatcher; one probe replayed the seed-2 event roll with the engine RNG to check flood reachability, and one exercised seed 12 day 28 to reach a natural flood.

## Report contents

- [01-drainage-trafficability-orientation.md](01-drainage-trafficability-orientation.md) — can the agent see tile capacity, pond depth, and field access?
- [02-rainfall-ponding.md](02-rainfall-ponding.md) — does prolonged rain pond fields and block work orders?
- [03-tile-relief-reopening.md](03-tile-relief-reopening.md) — does drainage remove water and reopen fields?
- [04-flood-playbook-response.md](04-flood-playbook-response.md) — are flood playbooks exposed and effective?
- [05-replant-or-writeoff.md](05-replant-or-writeoff.md) — does a drowned stand trigger a real replant or abandonment settlement?
- [06-profit.md](06-profit.md) — does a fixed-seed year reward drainage and fast flood response?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes.
- [verification.md](verification.md) — anchor and probe verification ledger.

## Method

- Evidence classes: `source-verified` (read and followed the cited symbol) and `runtime-probed` (executed through the public facade/dispatcher with a fixed seed).
- A full 365-day standard run is roughly 40 minutes wall-clock per `realism/bench/bench.json` (1460 ticks, p95 ~6.2 s/tick, dominant grid Night close), so full-year claims are supported by targeted multi-day probes, an RNG replay of the event roll, and the published benchmark metadata rather than a single uninterrupted year.
- Design docs read only as scoped: `README.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/environmental-systems.md`, `lat.md/crops.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

