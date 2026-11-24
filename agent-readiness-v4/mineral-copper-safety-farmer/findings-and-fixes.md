# Findings and fixes — mineral-and-copper-safety farmer (v4)

Statuses re-derived against current source on 2026-11-24. v1/v2/v3 findings were consulted but not copied; each symbol was re-opened. Seed-1 probes are under `/tmp/opencode/v4-probe*.ts`. The 20-day balanced-vs-deficient A/B was **not re-executed**; MC-01's consequence is source-verified and its NAV payoff remains an open calibration item.

## Ranked findings

### MC-01 — Critical — FIXED (source-verified; A/B not re-probed)

**Current evidence.** `deficiencySeverity` (`src/farmbench/engine/livestock-nutrition.ts:139`) is now called by the night tick (`src/farmbench/engine/livestock-tick.ts:79,942-944`) and its value is applied to nightly health (`healthPct: (herd.healthPct ?? 100) - deficiency * 1.5 - hazardHealthPenalty`, `:1011-1014`) and to the mortality rate (`+ (night ? deficiency * 0.006 : 0)`, `:1026-1042`). The v3 claim that no survival/production function reads deficiency flags is no longer true. A 20-day seed-1 A/B was not re-run in v4, so the *magnitude* of the reward is unverified.
**Fix applied.** Consume deficiency flags in health and mortality.
**Residual fix.** Add a regression asserting a balanced herd's NAV exceeds a deficient herd's after N days.

### MC-02 — Critical — still-open (partial)

**Evidence.** A clean dose still consumes lot value and adds +0.5 health; no `mineralsFollowup` result field reports spend versus health/survival gain (`src/farmbench/tools/livestock/registry-livestock-followups.ts:601-625`). With MC-01 wired, the gain now exists but is not surfaced or calibrated.
**Exact fix.** Expose a spend-vs-gain readout in `mineralsFollowup` and re-run the A/B as a profitability gate.

### MC-03 — High — still-open — no pre-dose copper-risk tool

**Evidence.** `assessCopperPoisoning` (`src/farmbench/engine/livestock-nutrition.ts:463`) is still called only inside `mineralsFollowup` after the lot is consumed (`src/farmbench/tools/livestock/registry-livestock-followups.ts:554`). A registry/tool-list scan found no `assess_copper_risk` tool, and `buildObservation` has no copper field. Risk remains commit-then-report: the agent must know "sheep + mineral-mix = poison" a priori.
**Exact fix.** Add a read-only `assess_copper_risk` tool calling the pure function with `{herdId, productId, quantityKg}`; require an `acceptCopperRisk` acknowledgement for sheep + `mineral-mix`; make the error payload's `accepted` SKUs species-aware.

### MC-04 — High — still-open — no mineral signals in default observation

**Evidence.** `observe*.ts` contains no `mineral`, `deficiencyFlags`, `copperRisk` or feed-hazard alert fields. `get_herd_status` does expose `minerals.inventoryKg`, `deficiencyFlags`, `deficient`, `dailyNeedKg` (seed-1 probe), and `get_welfare_report` is provider-visible, but `buildObservation` does not name them.
**Exact fix.** Add `minerals`/`withdrawalTicksRemaining` to `Observation.herds[]`, emit medium mineral and high copper-risk alerts, and add an `assess_herd_minerals` diagnostic deriving flags from diet/herd truth.

### MC-05 — Medium — FIXED — night hazard-lot downgrade reachable

**Current evidence.** The night lot loop (`src/farmbench/engine/livestock-tick.ts:895-923`) now computes `wetHolding`, `damp` (>18% moisture), `spoilage` (>0.1 storage loss) and `copperMismatch` (sheep + `mineral-mix`) in addition to the legacy `probe.hazardous`. Any of these sets `lotHazard`, scales feed quality through `feedHazardHealthFactor`, sets `hazardHealthPenalty`/`hazardMortality`, and posts a named `FEED_HAZARD_LOT` notice guarded by `alreadyPosted`. The v3 "four unreachable ingredient strings" block is closed. Residual: the pure `feedHazard` table still knows only those four strings — seed-1 probe `feedHazard('cattle-grain',600)` → `Unknown ingredient`, while `feedHazard('moldy grain',600)` → hazardous.
**Fix applied.** Key the downgrade off persisted lot state, not just ingredient names.

### MC-06 — Medium — still-open — feed-path copper has no safety settlement

**Evidence.** The `copperMismatch` branch in the tick applies health/mortality penalties (`livestock-tick.ts:899-911`) but books no treatment, vet bill or withdrawal. `assessFeedHazard`'s COPPER_TOXICITY branch (`src/farmbench/engine/livestock-ration.ts:281-288`, applied via `src/farmbench/tools/livestock/registry-livestock.ts:372-382,420-445`) likewise cuts health only; a sheep fed `mineral-mix` still has no `herdCare` withdrawal, so the sale is ungated.
**Exact fix.** On feed-path COPPER_TOXICITY, call `applyCopperPoisoning` or at least `recordTreatment` with the 28-day withdrawal so consequences match the dosing path.

### MC-07 — Low — still-open (partial) — schema still omits mineral args

**Evidence.** A seed-1 `exportToolSchemas()` probe shows `moldRisk` is now present for `manage_livestock`, but `deficiencyFlags` and `clearDeficiencies` are absent from the exported schema and from `src/farmbench/tools/input-schema-fallbacks.ts`. Dispatcher validation remains permissive, so probes work; a strict native tool-caller cannot express those two keys.
**Exact fix.** Add `deficiencyFlags` and `clearDeficiencies` to `COMMON_TOOL_ARG_KEYS`/`TOOL_ARG_KEYS_BY_NAME['manage_livestock']` in `input-schema-fallbacks.ts` and regenerate the JSON.

### MC-08 — Medium — still-open (improved) — no mineral economics floor

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents: -478835, profitable: false`; seeds 2/3 positive. Copper constants remain provisional estimates (`src/farmbench/engine/livestock-nutrition.ts:43-72`); the published floor is 1 cent (`scripts/check-reference-year.ts:13`).
**Exact fix.** Treat year-level profitability as external calibration; publish `provisional: true` in copper risk results until calibrated; do not claim scenario winnability.

## Verified pre-existing fixes (unchanged)

FX-01 copper poisoning commits real deaths/health/vet bill/withdrawal (`livestock-nutrition.ts:420-491,536-642`; `registry-livestock-followups.ts:537-626`); FX-02 `mineralBalancingDose` clears flags at Night and posts `MINERAL_BALANCED`; FX-03 withdrawal gate blocks sales and surfaces `withdrawalTicks` in observation and herd status. The withdrawal floor is now additionally enforced by `WITHDRAWAL_TOO_SHORT` (`registry-livestock-husbandry.ts:996-1017`).

## v3 findings now closed by applied fixes

MC-01 (deficiency consequence — source-verified, A/B not re-probed), MC-05 (reachable night hazard downgrade), FX-01/02/03 (pre-existing), plus the label-floor withdrawal fix relevant to the persona. MC-02, MC-03, MC-04, MC-06, MC-07 and MC-08 remain open; none regressed.
