# Verification — pollination-service apiary

## 1. Method and probe status

- **Source-first:** current findings were formed from current source/docs before consulting any prior report; the prior report's finding ids were used only as leads. **source-verified**
- **No tests / no live provider:** per operator constraint, no `bun test`, check chain, CI check, fixed-seed dispatcher probe, or LLM API call was run. **runtime-probed: none.**
- **Static evidence only:** all behavioral conclusions are derived from file/symbol reads and source arithmetic. A source-derived argument can prove an impossibility (e.g., a field-less contract can never record delivery) but cannot prove that a dispatcher path succeeds; those cases are explicitly marked as not re-probed. **source-verified**
- **No modifications:** source, tests, catalogs, config and `lat.md/` were untouched; only the eight markdown files in this report folder were written.

## 2. Label legend

| Label | Meaning used here |
| --- | --- |
| **source-verified** | Derived from current `/workspace/farmer-bench/src/farmbench` symbols or current non-test docs read in this audit |
| **committed-artifact** | Read-only committed artifact (e.g., `apiary.json`, `input-schema-fallbacks.json`) used as an input to a source-derived claim |
| **historical** | Prior-report/lead status; not treated as proof of current behavior |
| **runtime-probed** | Would require executing a dispatcher/model run — **no such evidence in this audit** |

## 3. Claim-by-claim verification roll-up

| Prompt check | Verification (current source symbol) | Result | Evidence class |
| --- | --- | --- | --- |
| `manageApiaryContracts` exposes offers/accept/inspect (+cancel) with offer id, field id, positive-integer hives; no missing alias | `apiary.ts#invokeApiaryTool:20-27`; `registry-apiary-contracts.ts#manageApiaryContracts:212+`; `input-schema-fallbacks.ts#fallbackArgKeysFor:1401-1420`, `#COMMON_TOOL_ARG_KEYS:1199-…`, `TOOL_ARG_ALIASES` `registry-types.ts:275-289`; generated keys in `input-schema-fallbacks.json` `tools.manage_bees` | Pass | source-verified + committed-artifact |
| `activePollinationContractColonyIds` reserves living colonies and frees on cancel | `bees.ts:749-765`; `registry-apiary-contracts.ts:436-451` (select), `:287-290`, `:331-333` (release); `reconcileApiaryContractsAfterColonyLoss` `bees.ts:1892-1908` | Pass | source-verified |
| `calibratedPollinationFeeCentsPerHive` is live and immune to caller/channel override | `calibrated-livestock.ts:551-557` (band `:515`); `registry-apiary-contracts.ts:168-175`; settlement `bees.ts:1803`, `:1806-1808`; no fee arg in schema | Pass | source-verified + committed-artifact |
| `pollinationFactor`/`pollinationSensitivity` read rented colonies at bloom; no-delivery settles only booking fee | `bees.ts:647-649`, `:688-713`; `agronomy.ts:1286-1291`, `:1393-1412`; `agronomy-field-weather.ts:8-28`; `crop-completion-harvest.ts:217-249`; `bees.ts:1788`, `:1805-1818` | Pass (field-timed) / **Fail for PS-01 (calendar fallback)** | source-verified |
| `assertApiaryContracts` and fresh offers hold across tick/year with one contract per year and no double credit | `invariants-livestock.ts:763-864`; `invariants.ts:165`; `registry-apiary-contracts.ts:144-152`, `:380-392`, `:452-466`; `apiary-booking-fee.ts:10-88`; `bees.ts:1912-1949` | Pass | source-verified |
| Resolved F100-01 / F100-02 confirmed at current symbols | `bees.ts:1819`, `:1923-1947`, `:1805-1809`, `:1912-1949`; `registry-apiary-contracts.ts:574`, `:507-519`; `apiary.ts:20-27`; `registry-apiary-contracts.ts:255-345`; `apiary-booking-fee.ts:31-88` | Pass (resolved) | source-verified |
| Still-open PS-01 confirmed at current symbol owner | `registry-apiary-contracts.ts:194-207` (no field on fallback offer), `:509` (seam skip); `bees.ts:815-826`, `:1568-1571`, `:1712-1716`, `:1788` | **Open (Low)** | source-verified |
| New/relevant post-remediation symbols live | `bees.ts#WATER_HAUL_CENTS_PER_L:97` → `colonyWaterHaulCostCents:159-163` → `registry-livestock-bees-actions.ts:473`; `bees.ts#DROUGHT_DEARTH_SEVERITY:96` → `bees.ts:1273-1277`; `apiary-quality.ts#driftExposureForPlacement:866-873` → `foundation.ts:888`, `observe-views.ts:4358` | Pass | source-verified |

## 4. Stage gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Classification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Contract exposure | Yes | Yes (M/A/E, no hidden prereq) | Yes (4 live handler verbs) | n/a | Yes (inspect + result codes) | n/a | Yes | Fully functional |
| 2 Colony reservation | Yes | Yes (living/unreserved) | Yes (contract + seam writes) | Yes (hives removed from honey pool) | Yes (harvest/bees gates, standing) | Yes (invariant + once-keys) | Yes (cancel + winter reconciliation) | Fully functional |
| 3 Fee authority | Yes | Yes | Yes (calibrated midpoint + seed bid) | Yes (fee persisted, no caller price) | Yes (offer fee readout) | Yes (deposit/refund/settlement once-keys) | Yes | Fully functional |
| 4 Yield contribution | Yes | Yes (field-timed path) | Yes (flowering + harvest factor) | **Partial (calendar fallback)** | Yes (pollination factor readout) | Yes (booking vs delivery once-keyed) | No for calendar fallback (PS-01) | Partially functional |
| 5 Recurrence/invariants | Yes | Yes | Yes (Night settlement) | Yes | Yes (standing, notices) | Yes (phase-boundary invariant, year rollover) | Yes (one/year, no double credit) | Fully functional |

"Repeatable and economical" is reported as **static support only** for every stage: no 365-day fixed-seed run was executed, so a terminal-state reachability claim is **not** made. **runtime-probed: none.**

## 5. Evidence limitations and non-finding notes

1. **Horizon/profitability not probed.** The persona uses seed `100-pollination-apiary`, `realism_v1`/`individual`, standard opening (`apiary: []`, `scenario.ts:790`), 365-day horizon. The 25% booking fee, 7,750-cent calibrated midpoint, 25,000-cent hive basis and 30-colony cap (`apiary.json`) show a coherent economy, but no seed-specific profit is asserted. **source-verified arithmetic; runtime-probed: none.**
2. **Sweep lens does not exercise contracts.** `lat.md/runner-scripts.md#Stress packs and scenario families` lists the apiary lens as scenario `apiary-fortnight` (family `S-O9`, `scenario-library.ts:119-125`, `:446-451`), whose driver `apiary_season_loop` only calls `manage_bees action=inspect` for 14 days (`lifecycle-drivers.ts:919-927`). The shipped sweep therefore cannot verify the rented-colony settlement loop; this is an evidence limitation, not a core-loop defect. **source-verified**
3. **Stale-offer friction after cancellation.** `pollinationOffers` re-advertises a cancelled current-year offer while `accept_contract` refuses it with `DUPLICATE_YEAR` because the deposit once-key persists (`apiary-booking-fee.ts:26-30`). Documented in stage 5; not counted as a finding because re-booking in the same year is intentional. **source-verified**
4. **Status tool depth.** `get_diversified_status` publishes contract `{id, status}` only (`diversification.ts:448-451`) and the apiary accept result carries `settlementDueDay` (`registry-apiary-contracts.ts:574`); no separate recurring deadline card for pollination settlement was found in the audited tool surface. This is an observation-depth note; the deadline readout required by the prompt is present at acceptance. **source-verified**

## 6. Confirmation of still-open item at current symbol owner

PS-01 is confirmed at its current symbol owner, `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` (fallback branch `:194-207`) together with the seam-stamp guard in `#manageApiaryContracts` (`:509`) and the field-dependent delivery gates in `src/farmbench/engine/bees.ts#rentedHivesForField:815-826`, `createApiarySystem:1568-1571` and the Night settlement `:1712-1716`, `:1788`. No other open findings were identified in the five stages. **source-verified**

## 7. Reproduction commands deliberately not run

`bun test`, `bun run reference:year`, `bun run reference:check`, any `*-smoke`/CI check, fixed-seed dispatcher probe, and any provider/model API call. All were excluded by the operator constraint. **runtime-probed: none.**
