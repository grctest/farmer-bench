# Findings and fixes — stone-bruise-rock-ingestion farmer

Severity-ranked, source-verified findings for the stone load docks root-crop value and rock without a trap bills repair and downtime lens. Every cited symbol was opened in current source and its live-caller chain traced across `src/`. No live model provider was used. Runtime claims are labelled as executed probes; committed-artifact claims are labelled as such.

## Verdict

**PARTIAL — both helpers are genuinely wired into harvest and hit cash/downtime, but the trap mitigation lever has no public writer, the dockage is visible only as a quantity reduction, and the published counterfactual is a herd-health proxy.**

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Rock-trap mitigation is an unwritable state seam | 1, 7 |
| F-02 | **Medium** | Bruise dockage is cash-real but not observable as a sale dockage | 1, 3, 8 |
| F-03 | **Medium** | Published counterfactual uses a herd-health proxy | 8 |
| F-04 | **Info (works)** | Suspected dead wiring is stale | 4, 5, 6 |
| F-05 | **Info** | Seeded stone damage is real | 4 |

---

## F-01 — High — Rock-trap mitigation is an unwritable state seam

- **Evidence:** `harvest.ts#rockIngestionOutcome:410` honours `trapEngaged`, but `rockTrap.engaged` is only read (`crop-completion.ts:1901`) and declared (`land-state.ts:82`); no tool writes it.
- **Stage:** 1, 7
- **Fix:** Persist trap engagement through `configure_machine` or a harvest-work-order effect argument and expose it in observation.

## F-02 — Medium — Bruise dockage is cash-real but not observable as a sale dockage

- **Evidence:** `crop-completion.ts:1739` computes the share and `:2214` reduces quantity; no lot `stoneBruiseDockagePct` field, observation entry or sale-receipt echo exists.
- **Stage:** 1, 3, 8
- **Fix:** Stamp the share on the lot and echo it in the sale payload and `saleableLots`.

## F-03 — Medium — Published counterfactual uses a herd-health proxy

- **Evidence:** `lifecycle-drivers-environmental.ts:1178` builds this lens with `herdLens(..., HEALTHY, WEAK)`; committed artifact seed 3 `deltaCents=418333`.
- **Stage:** 8
- **Fix:** Replace with a stony-field harvest counterfactual; mark remaining proxies with `proxy:true`.

## F-04 — Info (works) — Suspected dead wiring is stale

- **Evidence:** `crop-completion.ts:1739,1897,1907,2447,2497` call both helpers and post real `repairs`/`cash`, downtime and condition loss.
- **Stage:** 4, 5, 6
- **Fix:** No change; keep regression coverage.

## F-05 — Info — Seeded stone damage is real

- **Evidence:** `crop-completion.ts:2446-2480` rolls `stones.damage` and applies `withRecomputedResale`; `:2494-2503` posts the rock repair.
- **Stage:** 4
- **Fix:** No change.


## Verified working (no fix required)

`stoneBruiseDockagePct`, `stoneDamageProbability`, `rockIngestionOutcome`, `applyHarvestDowntime` are all live at harvest (`crop-completion.ts`), with real quantity, ledger and machine-state effects. Stone load and machine condition are observable before fieldwork. Caller-supplied price arguments are still rejected on sale paths (`registry-livestock-sales.ts:176,391`).

## Probe method and limits

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases.

**Artifact-backed only (not runtime-probed here).** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` is committed evidence produced by `src/farmbench/runner/scenario-library.ts#runAllLensCounterfactuals`; it is replayed by `bun run reference:check` but was not re-executed by this audit.

## Blockers

No live model was used; runtime evidence came from a local byte-identical source snapshot because the workspace mount throws EIO for direct bun reads. The seed-1 season did not harvest a stony field, so dockage, repair and downtime are source-verified and pure-helper-probed but not dispatcher-observed; the committed lens delta is seed 3 and health-proxy based.
