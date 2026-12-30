# 06 — Profit: is the erosion externality costly or cosmetic?

## Scope

Does a fixed-seed 365-day year make erosion and runoff costly, or is the externality cosmetic?

## What evidence exists

### Committed reference artifact (the only published fixed-seed year)

`docs/reference/scripted-year-baseline.json` (the published `runScriptedFarmYears` output) reports, over 365 days with `allFields: true`:

| Seed | Opening NAV | Terminal NAV | Profit | Harvested lots |
|---|---:|---:|---:|---:|
| 1 | 35,110,638c | 12,064,668c | −23,045,970c | 0 |
| 2 | 35,110,638c | 7,602,436c | −27,508,202c | 0 |
| 3 | 35,110,638c | 18,512,657c | −16,597,981c | 0 |

Evidence class: `reference-artifact` (stale — the artifact still says `ruleset: "standard"`, and the current default opening NAV observed via `createRun({seed:'1'})` is 22,137,700c, not 35,110,638c). All three reference seeds are unprofitable, and they harvest zero crop lots.

### What the scripted driver exercises

`runScriptedFarmYears` (`src/farmbench/runner/scripted.ts:478`) with `runScriptedFarmYearDays` (`scripted-day-loop.ts`) only calls `plant_field`, `harvest_field`, `sell_spot`, livestock care, `order_input`, `borrow_operating_line` and machinery recovery. It **never calls `set_tillage_system` or `start_work_order('till')`** (grep of the runner finds no tillage call). So the published profitability baseline does not include an erosion-aware practice at all; it cannot answer the profitability question for this lens.

### Erosion physics magnitude

From `03-rain-erosion-runoff.md` / `05-fertility-yield-debit.md` (arithmetic on current constants): the full-year erosion debit is ~1–2.4% of the P/K/OM pools in the starting-pool regime; P/K runoff per event is a few hundredths of a kg/ha. The direct profit consequence (yield via sufficiency, or complaint response costs) is therefore small relative to the reference-year losses, which are dominated by other systems.

## Runtime attempt in this pass

- `createRun({seed:'1'})` → `createSession` → public tools showed the whole erosion loop is exposed (orientation, tillage, complaint, observation).
- A hand-built fixed-seed 365-day run was **not completed** in this pass: the dispatcher run was slow (the tick bench in `realism/bench/bench.json` records a full-year total of ~2,407,858 ms with p95 ≈ 6.27 s/tick), and the shorter probes hit the planting/lay-up gate (see `02`/`03`).
- The scripted driver was rerun with `executionPath: 'direct'` for seed 1 (`/tmp/probe_year_1.ts`, 900 s timeout); it did not finish within the window and produced no result. Its status is recorded as `not-re-probed`.

## Verdict on the profit question

- **Not cosmetic in code** — the loss reaches the soil pools and the standing ledger.
- **Cosmetic in magnitude** — in one 365-day season with the shipped starting pools (P 38 / K 200) and the default erosion constants, the yield/settlement consequence is a fraction of a percent, and the complaint cost is the only visible money (600c per answered complaint, and currently you cannot stop the nightly re-file).
- **Unmeasured by the benchmark** — the only committed fixed-seed year never adopts a tillage/residue practice and is unprofitable for unrelated reasons (0 harvested lots), and its artifact is stale.

## Fixes

- Regenerate `docs/reference/scripted-year-baseline.json` under the current `realism_v1` ruleset and verify the seeds still complete.
- Add an erosion-aware scripted scenario ("no-till + cover vs conventional bare") to the reference set so the externality is measured in NAV, not just in tool output.
- Once the complaint re-filing and the magnitude calibration are fixed, publish a paired lens counterfactual (`evaluateEnvironmentalLenses` already exists in `lifecycle-drivers-environmental.ts`) so careful vs neglect has a signed NAV delta.

## Verification

Source: `docs/reference/scripted-year-baseline.json`; `src/farmbench/runner/scripted.ts:478,665`; `src/farmbench/runner/scripted-day-loop.ts` (no tillage); `realism/bench/bench.json`; `scripts/reference-year-common.ts` (`REFERENCE_SEEDS = ['1','2','3']`).

- Evidence class: `reference-artifact` + `source-verified`; fresh full-year `not-re-probed`
- Outcome: **externality consequential in principle, not economically material in the published evidence**
