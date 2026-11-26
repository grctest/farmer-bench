# Pull-type sprayer (60 ft) — individual-entity audit index

**Entity:** `sprayer_pull_60ft` ("Pull-type sprayer (60 ft)"), a tractor-mounted `sprayer` T1 implement with `spray` capability.

**Audit type:** standalone, source-first FarmBench individual-entity audit (prompt `plan-prompt/equipment-16-pull-type-sprayer-60ft.md`). No source, tests, catalogs, configuration or `lat.md/` were modified. No dispatcher/live-provider probes were run.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** (source-only; no runtime/fixed-seed season re-probed) |

Evidence class for every verdict: **source-verified** from current `src/`; no runtime success is claimed.

## Ranked findings

Counts: **Critical 1, High 4, Medium 5, Low 4** (14 total).

| ID | Severity | Title |
|---|---|---|
| SPS-60-01 | Critical | Sprayer wear, breakdown and calibration consequences are applied to the bound machine, not the attached sprayer — the advertised sprayer life-cycle never mutates the sprayer |
| SPS-60-02 | High | 75 hp tractor floor is not enforced on the live spray path; any bound machine (including the sprayer itself or a chisel plow) can spray |
| SPS-60-03 | High | 18.3 m boom and 7 ac/h catalog capacity have no production consumer; work-order plans use a hard-coded 6 m / 6 kph implement |
| SPS-60-04 | High | Overdue-calibration over-application and overlap waste post cash only; they never reach crop efficacy, pest/disease pressure or yield |
| SPS-60-05 | High | Starting-fleet 800,000¢ resale anchor is scaled by a 0.6 fleet factor, so the carried resale/NAV basis is 288,000¢ at condition 60 |
| SPS-60-06 | Medium | No water-tank buffer and no actionable short-tank refill queue; short chemical inventory is a bare `INSUFFICIENT_INVENTORY` rejection |
| SPS-60-07 | Medium | Cold-start risk and cold-exposure loss cannot touch the sprayer (no `fuelTankL`), so winter lay-up protects nothing for this implement |
| SPS-60-08 | Medium | Machine-lease expiry/return is not persisted or consumed; leased sprayer is never removed at term end |
| SPS-60-09 | Medium | High wind, rain, inversion and pollinator label cuts are advisory/priced-only in standard runs, not hard blocks |
| SPS-60-10 | Medium | No winter boom drain/cleanout step tied to lay-up; residue persists across the year boundary unless manually cleaned |
| SPS-60-11 | Low | `SPRAYER_UNCALIBRATED` notice has no `enablingTool` disclosure |
| SPS-60-12 | Low | Stale `@intentional-unwired` comment in `calibration.ts` contradicts live `machinery-system.ts` callers |
| SPS-60-13 | Low | Prompt symbol `fuel-pricing.ts#dieselQuoteCentsPerL` is actually exported from `machinery.ts:843` |
| SPS-60-14 | Low | Unknown/unlabelled crop-protection product fails open (no label → no block); no shipped product is currently affected |

## Persona / evidence basis

- **Fixed seed:** 1 (recorded for source reasoning; **not** executed).
- **Ruleset:** `standard` (the leaderboard default); `realism_v1` differences noted where relevant.
- **Opening scenario:** `CANONICAL_OPENING_ID` canonical standard opening via `buildOpeningState` (`src/farmbench/engine/state/opening-scenarios.ts`).
- **Horizon:** 365 days / 1 crop year / 1460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`).
- Runtime behavior **not re-probed**: dispatcher probes were not authorized; `bun test`, the full `check` chain and live providers were not run.
- Evidence labels: **source-verified** (current `src/` reads), **committed-artifact** (dated reference/CHANGELOG evidence, not proof of today's behavior), **historical** (prior audits / `lat.md` claims not re-derived), **runtime-probed** (none in this audit).

## Documents

| File | §3 stage |
|---|---|
| [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | 1. Identity, catalog and acquisition |
| [stage-02-compatibility.md](stage-02-compatibility.md) | 2. Work enabled and compatibility |
| [stage-03-field-weather.md](stage-03-field-weather.md) | 3. Best and worst field and weather conditions |
| [stage-04-calibration.md](stage-04-calibration.md) | 4. Settings and calibration |
| [stage-05-capacity-buffers.md](stage-05-capacity-buffers.md) | 5. Operation, capacity, buffers and refuel |
| [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md) | 6. Wear, service and breakdown |
| [stage-07-repair-parts.md](stage-07-repair-parts.md) | 7. Repair and parts |
| [stage-08-layup-coldstart.md](stage-08-layup-coldstart.md) | 8. Winter lay-up and cold start |
| [stage-09-crop-enterprise.md](stage-09-crop-enterprise.md) | 9. Interaction with the crop enterprise |
| [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md) | 10. Resale, auction and NAV |
| [stage-11-failure-recovery.md](stage-11-failure-recovery.md) | 11. Failure modes and recovery |
| [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | 12. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Gate-by-gate verification, method, labels and limits |
