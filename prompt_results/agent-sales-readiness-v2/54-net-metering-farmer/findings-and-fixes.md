# Findings and fixes — The net-metering farmer

## Evidence standard

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.


## Active findings (severity-ranked)

### F-01 — Live export tariff bypasses the catalog electricity price (Medium)

**Label: runtime-probed + source-verified.** `sell_power_export` paid 8,507 kWh × 8c = 68,056c at `tariffCentsPerKwh:8`, while `src/farmbench/catalog/data/products/utility.json` publishes 12c/kWh. `src/farmbench/engine/power-system.ts:48-51` hard-codes `POWER_EXPORT_CENTS_PER_KWH = 8` and `#powerExportQuoteCents` falls back to it without a catalog price argument.

**Fix:** Thread the validated utility price from `ToolInvocationContext` into `powerExportQuoteCents` and into energy-generation pricing; keep the 8c value only as a documented fallback.

### F-02 — Standalone surplus helper has no posting caller (Medium)

**Label: source-verified.** `src/farmbench/engine/power-system.ts:432-438` `creditStandalonePowerSurplus` has no production caller. The only runtime reachability is advisory text at `src/farmbench/tools/registry/diversification.ts:605-608`, where `standalonePowerSurplusKwh` is reported but never settled; `src/farmbench/tools/registry/operations.ts:1039` also uses it only as a metered readout.

**Fix:** Wire the helper into `sell_power_export` behind the same lien/grid gates, or delete it so the published seam has no dead valuation.

### F-03 — 365-day season evidence never exercises a standalone export sale (Medium)

**Label: runtime-probed + committed-artifact + source-verified.** Seed-1 scripted scenario toolCodes omit any export tool; committed lens 54 `deltaCents:1195000`, `seed:"3"` shares lens 53 hash; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1388` injects a proxy consumed by scoring only.

**Fix:** Add a lane that credits the export meter and calls `sell_power_export`, with a grid-down counterfactual asserting zero credit.

### F-04 — Prompt premise "no grid-export path" is stale (Info)

**Label: runtime-probed.** `sell_power_export` settled +68,056c cash on seed 1 with forged price args ignored; two dispatcher tool names are exposed through `diversificationToolEntries`.

**Fix:** Correct the audit prompt; keep F-01/F-03 as the real gaps.

## NOW-FIXED since the prior sweep

- Prior F-04 "no runtime probe could be executed" — **resolved**: seed-1 export probes now run and are recorded as runtime-probed.
- Prior framing "no tool ever settles power sold back to the grid" — **resolved as stale**: two live tools settle metered export; the remaining gaps are tariff provenance and evidence coverage.
- Prior claim "outage tools only gate or notify" — **partially resolved**: the gate is real and blocks cash settlement at runtime; nightly fuel cost is source-verified.

## Fix order

1. F-01
2. F-02
3. F-03
4. F-04
