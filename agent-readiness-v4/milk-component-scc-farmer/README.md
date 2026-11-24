# Milk-component and SCC farmer — agentic readiness audit (v4)

## Scope

One narrow strategy over a full 365-day season on the public tool surface: a milk-quality specialist whose edge is components (fat/protein), somatic-cell count inside premium gates, and a cold bulk tank so no load is dumped. Genetics, ration formulation, dairy processing lines and direct marketing are out of scope except where a milk-quality decision directly changes them. Household and succession are out of scope.

This is a **fresh current-state re-analysis**. The v1/v2/v3 lineage was consulted: v3 `milk-component-scc-farmer/` (README, seven stage docs, findings-and-fixes) is the direct prior record, and the cross-persona fixes in `CHANGELOG.md` and `lat.md/agent-readiness.md` (V3 findings remediation, Post-v2/Final passes) were read to learn which v3 findings were later applied. Every cited symbol below was re-opened in current source; the headline v3 fixes (integer kg lots, component persistence, cold-chain tools, dry-off wiring) were re-verified, and seed-1 probes re-ran where cheap.

## Method

1. Read all seven prompt stages in `prompts/71-milk-component-scc-farmer.md` and all seven v3 stage docs; preserved the v3 stage filenames and re-derived each conclusion from current code.
2. Confirmed the applied V3 remediation claims in current source: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` now quantizes kg lots to integers (`:842-845`); `src/farmbench/engine/livestock-tick.ts:1160-1161` now persists components; `dairyDryOffDue` is wired at `livestock-tick.ts:665,667,1055`; a priced cooler seam exists in `src/farmbench/tools/registry/animal-care.ts:1281-1374`.
3. Seed-1 fixed-seed probes through `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no live provider) confirmed: adult dairy purchase + `end_phase` does not crash; `run_herd_diagnostic kind=scc` still returns a random `0.71`; `milk_test` on a dairy herd reports `milkFatPct: 3.2`, `milkProteinPct: 2.9`; `manage_dairy action=get_dairy_status` returns `tankTempC`, cooler capacity and graded `dumpShare`. Probes are under `/tmp/opencode/v4-probe*.ts`. The kg collect itself was **not** re-probed end-to-end (a new parlor has a 28-day lead time and blocks the collect with `PREREQUISITE`); that finding is source-verified only.
4. Profitability references were re-read from `docs/reference/scripted-year-baseline.json` and `scripts/check-reference-year.ts:13`, not copied from v3.

## Fresh bottom line

**Now FIXED (v3 criticals closed).** The advertised kg raw-milk path no longer mints a fractional lot: `collectLivestock` writes `Math.max(1, Math.round(stockUnits / LB_PER_KG))` (`registry-livestock.ts:842-845`), so the next `end_phase` no longer fails the safe-integer invariant. Component levels are now persisted nightly (`livestock-tick.ts:1160-1161`) and surfaced by `milk_test`/herd status (`observability.ts:615-616`, `foundation.ts:337-338`); the seed-1 probe returned non-null fat/protein. The calibrated dry period is live (`dairyDryOffDue` wired at `livestock-tick.ts:665,667,1055`, plus a priced `dry_off` action using `dryOffEconomics` at `registry-livestock-husbandry.ts:137`). Cold-chain management is now a real agent action: `manage_dairy` exposes `cool_tank`, `service_cooler` and `get_dairy_status` (`animal-care.ts:1281-1374`) backed by `COOL_TANK_COST_CENTS`/`COOLER_SERVICE_COST_CENTS` (`dairy-operations.ts:159-161`), and `tankDumpNotice` now raises `WARM_TANK` for a residual-warm tank (`dairy-operations.ts:248-267`) with `observe-alerts.ts:813` naming `cool_tank`.

**Still open.** SCC diagnostics remain a random number with no link to herd SCC (`herd-health-programme.ts:163-164`; probe result 0.71). The 400k dump gate still preempts the calibrated 500k penalty and 750k rejection (`registry-livestock.ts:742`, `registry-livestock-sales.ts:507`), and `milkSccDiscountFactor` is still advisory-only (`livestock-depth.ts:320`). `milk_test` passes only `{ currentTick }` to `dairyPerCow` (`observability.ts:592`), so the per-cow view still uses the 3 C default despite the helper now accepting `tankTempC` (`livestock-cohorts.ts:1013,1025`). Quality is priced but the seed-1 reference year is still slightly unprofitable (−478,835 c) while quality itself remains a deterministic non-agent variable. Component quality is not controllable by this persona.

## Findings at a glance

Status is **FIXED** (v3 finding verified closed in current source), **still-open** (re-verified broken), **NEW**, or **REGRESSED**. Severity: Critical blocks a season or the core quality loop; High means an advertised capability is dead/misleading; Medium a partial/dead mechanic; Low a discoverability/drift gap.

| ID | Severity | Status | Summary |
|---|---|---|---|
| M1 | Critical | FIXED | kg collect now mints an integer-quantity lot (`registry-livestock.ts:842-845`); no next-tick invariant crash |
| M2 | High | still-open | `run_herd_diagnostic kind=scc` still returns a random 0..1 and never reads/writes herd SCC |
| M3 | High | FIXED | Components persisted nightly (`livestock-tick.ts:1160-1161`) and shown by `milk_test`/herd status |
| M4 | High | still-open (partial) | `dairyPerCow` now uses calibrated peak + components, but `milk_test` still omits real `tankTempC` |
| M5 | Medium | still-open | 400k dump gate preempts calibrated 500k penalty/750k rejection; `milkSccDiscountFactor` advisory-only |
| M6 | Medium | FIXED (residual legacy callers) | `dairyDryOffDue` wired in the tick and a priced dry-off tool added; two legacy callers remain |
| M7 | Medium | FIXED | Priced `cool_tank`/`service_cooler` tools + graded warm-tank notice naming `cool_tank` |
| M8 | Medium | still-open | Attrition cause still not surfaced in notices or `get_herd_status` |
| M9 | Medium | still-open (source-verified) | Processor-line capital still unaffordable from opening cash after a parlor; not re-probed |
| M10 | Medium | still-open (improved) | Quality priced but seed-1 reference year still −478,835 c; no quality-differential floor |
| M11 | Low | still-open | Components deterministic from lactation day/SCC/mastitis; no agent lever |
| M12 | Low | FIXED | Exported tool schemas now advertise `product`/`unit`/`inventoryLotId`/`kind` |
| W1 | — | FIXED | Wood yield, Class III component pricing, grade labels, spoilage, withdrawal gates and tank state verified live |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Lactation | [stage-2-lactation.md](stage-2-lactation.md) |
| 3. Components | [stage-3-components.md](stage-3-components.md) |
| 4. SCC | [stage-4-scc.md](stage-4-scc.md) |
| 5. Cold chain | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6. Sale | [stage-6-sale.md](stage-6-sale.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Severity legend

- **Critical** — blocks a 365-day season or the core milk-quality loop.
- **High** — an advertised capability is dead, unusable, or misleading.
- **Medium** — a partial/dead mechanic or hidden state.
- **Low** — documentation/schema drift with small agent impact.
- **FIXED / still-open / NEW / REGRESSED** — status relative to the v3 audit, re-derived against current source.
