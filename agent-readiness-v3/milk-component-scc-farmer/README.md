# Milk-component and SCC farmer — scenario readiness (v3 fresh audit)

## Scope

One narrow strategy over a full 365-day season on the public tool surface: a milk-quality specialist whose edge is components (fat/protein), somatic-cell count inside premium gates, and a cold bulk tank so no load is dumped. The audit asks whether that narrow dairy-quality tech tree works end-to-end — not whether general farming works. Genetics, ration formulation, dairy processing lines and direct marketing are out of scope except where a milk-quality decision directly changes them. Household and succession are out of scope.

This is a genuine fresh re-analysis against the current tree. The prompt's instruction to write to `agent-readiness/` was overridden by the operator to `agent-readiness-v3/`. No `agent-readiness/` or `agent-readiness-v2/` folder exists for this scenario (prompt 71 is in the new range 27-91); the related `agent-readiness-v3/cow-farmer/` and `agent-readiness-v3/value-added-direct-marketing-farmer/` were skimmed for orientation only. Every finding below was re-derived from current source and from seed-1 dispatcher probes.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/`), with emphasis on `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md`.
2. Traced each tool from its registry entry through handler, engine helper, ledger/inventory mutation and observation.
3. Probed with fixed seed `1` through `createRun({ seed: '1' }) -> createSession -> invokeTool` (no live model provider). Probes covered orientation/tool discovery, dairy acquisition, lactation and dry-off, component settlement, SCC diagnostics, tank behaviour, withdrawal gates, processor acceptance, a 365-day fed dairy season, and crash reproduction. Probe scripts live outside the repo (`/home/opencode/mcscc/p*.ts`), derived from the current `src/` tree.
4. Verified cited symbols against the current source; line numbers were re-read, not copied from any older audit.

## Fresh bottom line

**What works now (post-v2 calibration fixes are live).** The calibrated dairy stack is on the live sale path: `dailyMilkKg` uses Wood's curve and `calibratedPeakYieldKg()` (`src/farmbench/engine/dairy-operations.ts:53-65`), and collect/settle derive fat and protein and price them against Class III bases with an SCC premium and a single non-compounded multiplier (`dairy-operations.ts:373-506`, `tools/livestock/registry-livestock.ts:759-767`, `tools/livestock/registry-livestock-sales.ts:520-600`). A seed-1 lb-path probe settled milk with `componentMultiplier 0.898`, `sccDiscount 1.022`, `netPriceMultiplier 0.917`, grade `standard`, and no spoilage; the same sequence posted cash and survived the next tick. Withdrawal gates on treated milkers are live in both collect (`registry-livestock.ts:663-695`) and the value-added processor (`engine/value-added-processing.ts:364` via `engine/food-safety.ts:57-70`). The cold chain is real state: `dairyTankTick` persists temperature and a graded dump share (`dairy-operations.ts:143-157`, `engine/livestock-tick.ts:734-741`).

**What breaks now.** The advertised kg raw-milk path is broken: `manage_livestock collect ... unit:'kg'` mints a fractional `quantity` (probe: 24.04 kg) that fails `assertStateInvariants`' safe-integer check on the very next phase, hard-crashing the season (M1, Critical/NEW). SCC diagnostic testing is cosmetic — `run_herd_diagnostic kind=scc` records a random 0..1 and never reads or writes herd SCC (M2, High/NEW). Component levels are never persisted, so `milk_test`, `get_herd_status` and `get_livestock_status` always report `milkFatPct`/`milkProteinPct` as `null` before a load is collected (M3, High/NEW); components are also not agent-controllable, being a deterministic function of lactation day and SCC/mastitis. The calibrated 60-day dry period helper `dairyDryOffDue` is dead; the live dry-off is still the legacy day-305 cutoff (M6). The tank cannot be managed by any tool, and the warm-only (post-event) observation alert is suppressed (M7). The SCC rejection/penalty bands are unreachable on the live sale path because the older 400k dump gate fires first (M5). A fed 365-day run earned ~$66.4k of milk revenue but NAV fell from $265.9k to $236.1k; there is no profitability floor, and no seed-1 cooler-failure event ever exercised the dump path (M10).

## Findings at a glance

Status is **NEW** (this is a new scenario audit), **still-open** (verified broken in current code), or **FIXED** (verified working in current code). Severity: Critical blocks a 365-day season or the core quality loop; High means an advertised capability is dead, unusable or misleading; Medium means a partial/dead mechanic or hidden state; Low means documentation/schema drift with small agent impact.

| ID | Severity | Status | Summary |
|---|---|---|---|
| M1 | Critical | NEW | `collect unit:'kg'` mints a fractional kg lot that crashes the next phase's invariant check; blocks the advertised raw-milk processor path |
| M2 | High | NEW | `run_herd_diagnostic kind=scc` returns a random 0..1 and never touches herd SCC; no test-to-treatment lever |
| M3 | High | NEW | Fat/protein never persisted; `milk_test` and herd status always report them `null` before sale |
| M4 | High | NEW | `milk_test` per-cow uses hardcoded 27 kg peak and a default 3 C tank, ignoring calibrated yield and real tank state |
| M5 | Medium | NEW | SCC dump gate at 400k preempts the calibrated 500k penalty and 750k rejection; `milkSccDiscountFactor` is advisory-only |
| M6 | Medium | NEW | Calibrated 60-day dry period (`dairyDryOffDue`) is dead; live dry-off stays at day 305 |
| M7 | Medium | NEW | No tool controls tank cooling; warm-only dump alerts suppressed in observation after a cooler-failure event ends |
| M8 | Medium | NEW | Bought dairy herd attrited 10 -> 9 by day 2 even when fed and watered; full-season reliability risk |
| M9 | Medium | NEW | Value-added processor unreachable with a dairy setup at seed 1 (line purchase INSUFFICIENT_FUNDS); kg path also crashes |
| M10 | Medium | NEW | Quality priced but not profitable: 365-day run earned ~$66k milk revenue yet NAV fell ~$30k; no profitability floor |
| M11 | Low | NEW | Component quality is not an agent decision — derived deterministically from lactation day/SCC/mastitis; no fat/protein input |
| W1 | — | FIXED | Wood-curve yield, Class III component pricing, SCC premium, grade labels, spoilage share, withdrawal gates and tank state are live and settle real cash |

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
| Ranked findings and exact fixes | [findings-and-fixes.md](findings-and-fixes.md) |

Each stage document follows: intended behavior (lat.md) -> what works now (current source + probe) -> what is broken or missing now -> exact fixes.
