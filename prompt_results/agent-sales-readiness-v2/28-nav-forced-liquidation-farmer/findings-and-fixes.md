# Findings and fixes — nav-forced-liquidation farmer

Severity-ranked, source-verified findings for the book value buckets and bankruptcy haircuts must agree with what sales actually realize lens. Every cited symbol was opened in current source and its live-caller chain traced across `src/`. No live model provider was used. Runtime claims are labelled as executed probes; committed-artifact claims are labelled as such.

## Verdict

**MOSTLY WORKS — both NAV bases share one bucket fold and haircut table and the seed-1 run is byte-identical to the committed baseline; haircuts remain scoring math rather than realized liquidation quotes, and the counterfactual is a machine-resale proxy.**

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Medium** | Forced-liquidation haircuts are scoring math, not realized sale quotes | 5, 8 |
| F-02 | **Medium** | Lens counterfactual is a machine-resale proxy | 8 |
| F-03 | **Low** | collectRawSums is module-private | 2 |
| F-04 | **Low** | Seed-1 run has zero growing/perennial/ecosystem buckets | 3, 4 |
| F-05 | **Info (works)** | Single-fold NAV and rankability verified by byte-identical probe | 1, 6, 7, 8 |

---

## F-01 — Medium — Forced-liquidation haircuts are scoring math, not realized sale quotes

- **Evidence:** `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS:778-803` feeds `forcedLiquidationNav:949`; no sale tool consumes the table — `sell_machine`, `sell_structure`, `sell_land` use catalog/resale/quote prices. Helper probe prints the table; seed-1 probe shows bases diverge.
- **Stage:** 5, 8
- **Fix:** Document haircuts as scoring-only, or derive liquidation sale quotes from the same table and assert agreement.

## F-02 — Medium — Lens counterfactual is a machine-resale proxy

- **Evidence:** `lifecycle-drivers-environmental.ts:1215` `machineLens('28-nav-forced-liquidation-farmer','machine resale value',SOUND,WORN)`; committed seed-3 artifact `deltaCents=349952`.
- **Stage:** 8
- **Fix:** Replace with a holding-vs-forced liquidation scenario and publish the seed-1 delta.

## F-03 — Low — collectRawSums is module-private

- **Evidence:** `engine/scoring.ts:535` declares `function collectRawSums` with no `export`; it is reachable only via `computeNav`/`forcedLiquidationNav`.
- **Stage:** 2
- **Fix:** Export it as a read API or mark it internal in `lat.md/scoring.md`.

## F-04 — Low — Seed-1 run has zero growing/perennial/ecosystem buckets

- **Evidence:** Seed-1 probe shows `growingCrops:0`, `perennialStands:0`, `ecosystemCredits:0` at both boundaries; those valuation helpers are live in source but unexercised by the driver.
- **Stage:** 3, 4
- **Fix:** Add a mid-season scenario carrying priced stands and verified credits.

## F-05 — Info (works) — Single-fold NAV and rankability verified by byte-identical probe

- **Evidence:** `navCore:745` shared by `computeNav:757` and `forcedLiquidationNav:949`; `scoreFarmRun:968` forces bankruptcy basis; `RANKABLE_OUTCOMES` at `rankability.ts:9`; seed-1 profit/hash match committed baseline.
- **Stage:** 1, 6, 7, 8
- **Fix:** No change.


## Verified working (no fix required)

`computeNav`, `FORCED_LIQUIDATION_HAIRCUTS`, `forcedLiquidationNav`, `scoreFarmRun`, `growingCropValueCents`, `perennialStandValueCents`, `ecosystemNavCents` and `RANKABLE_OUTCOMES` all resolve in current source. Both bases share one bucket fold; bankruptcy forces the forced basis; the seed-1 365-day run reproduces the committed NAV, profit and hash byte-for-byte.

## Probe method and limits

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases.

**Artifact-backed only (not runtime-probed here).** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` is committed evidence produced by `src/farmbench/runner/scenario-library.ts#runAllLensCounterfactuals`; it is replayed by `bun run reference:check` but was not re-executed by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local source snapshot because the workspace mount throws EIO for direct bun reads. The seed-1 year carries no growing/perennial/ecosystem buckets and no liquidation sale, so those claims are source-verified only; the committed lens delta is seed 3 and machine-resale proxy.
