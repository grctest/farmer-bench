# Sugar-beet grower — individual-entity audit (FarmBench)

Standalone, source-first audit of the `sugar_beet` ("Sugar beets") field crop against
`plan-prompt/crops-13-sugar-beet.md`. Work was confined to this folder; no source,
tests, catalogs, config or `lat.md/` were modified, and no sibling entity folder was
touched. No web/network was used.

## Persona and evidence boundary

| Item | Value |
|---|---|
| Entity | `sugar_beet` (`Sugar beets`), coop-only root crop |
| Seed | **3** (fixed; the only profitable seed in the committed reference) |
| Ruleset | `standard` (leaderboard default) |
| Opening | `CANONICAL_OPENING_ID` (`src/farmbench/engine/state/opening-scenarios.ts`) |
| Horizon | 365 crop days / 1460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Runtime | **Not re-probed.** No dispatcher probe was authorized; no `bun test`, no full check chain, no live provider. |
| Evidence classes | **source-verified (SV)** = read from current `src/`; **committed-artifact (CA)** = dated file evidence (README/CHANGELOG/reference); **historical (H)** = prior audit used only for ID/probe preservation. No claim here is runtime-probed. |

Source-first rule was followed: all findings were formed from current `src/` reads
before consulting prior audit folders (`agent-readiness-v4/root-crop-storage-farmer`
was read afterwards only to preserve IDs). Design intent was taken from the permitted
non-test `lat.md/*.md` set plus root `README.md` and `CHANGELOG.md`; `plans/` and
`deferred/` were not used for status.

## Verdicts

- **Overall: Partially functional.** The catalog→plant→grow→harvest→grade→clamp→sale→ledger spine is wired and source-verified, but several sugar-beet-advertised mechanics are partial, invisible, or gated by catalog-wide rather than owned-machine checks.
- **Technical support: Partially functional.** The loop executes, but sucrose/tare are not observable to the agent, the `beet_defoliator_lifter` is not a hard binding requirement, clamp rot is condition-blind, the next-season plow is a priced warning rather than a gate, and the sugar-beet replant path is absent.
- **Economic viability: Not verifiable.** No sugar-beet-only fixed-seed 365-day result exists; the committed whole-farm reference is profitable only on seed 3 (seeds 1–2 unprofitable) (CA). This audit does not claim crop profitability.

## Findings summary

Critical **0**, High **3**, Medium **7**, Low **1** (11 total). See
[`findings-and-fixes.md`](findings-and-fixes.md) for ranked fixes, exact symbols and
positive/negative regression scenarios.

| ID | Sev | One-line finding |
|---|---|---|
| SB-01 | High | Sugar content %, tare % and US No.1/2/sample bands are never published to the agent; `get_crop_guide` shows a generic grain stage ladder, not root bulking. |
| SB-02 | High | `beet_defoliator_lifter` crop scope is checked against the whole catalog, not an owned/bound machine; a generic harvester is accepted. |
| SB-03 | High | Clamp rot is condition-blind and sugar/tare do not degrade over the holding window; frost protection is prose only. |
| SB-04 | Medium | Post-beet plow is a warning + 0.85 penalty, not a mandatory next-season gate. |
| SB-05 | Medium | `isSpecialtyCrop`/`SPECIALTY_CROP_IDS` and the `root_crop` flag are not live prerequisites. |
| SB-06 | Medium | 5 °C soil-temp gate drifts from the advertised 4 °C, calibrated tiers exclude sugar beets, and there is no sugar-beet replant trigger. |
| SB-07 | Medium | Harvest calendar window (Sep 20–Nov 15) is not enforced/published; frost gate uses today's weather, not a forward forecast. |
| SB-08 | Low | Dead helpers: `crustingStandFactor`, `elevatorSettlementCents`, `isSpecialtyCrop` (see SB-05). |
| SB-09 | Medium | `seedCountRow('sugar_beet', 25_000)` conflicts with the 55,000 seeds/ac catalog rate. |
| SB-10 | Medium | Economic viability of the crop is unverified: no crop-scoped fixed-seed baseline or counterfactual lane. |
| SB-11 | Medium | The 0.8 coop-contract fallback haircut is applied silently at harvest with no observation/alert. |

## Stage documents

Each stage carries an evidence matrix and the full trace
(tool/schema → registration/availability → handler → engine mutation → scheduler/Night
→ persisted state/invariants → observation → ledger/NAV → source symbols → evidence
class) plus the seven gates.

1. [Identity, catalog and discovery](stage-1-identity-catalog-discovery.md)
2. [Site and soil: best and worst ground](stage-2-site-and-soil.md)
3. [Nutrition: good and bad](stage-3-nutrition.md)
4. [Weather and climate: good and bad](stage-4-weather-and-climate.md)
5. [Management practices: best and worst](stage-5-management-practices.md)
6. [Planting calendar: right, too early, too late](stage-6-planting-calendar.md)
7. [Growth and monitoring](stage-7-growth-and-monitoring.md)
8. [Harvest timing: right, too early, too late](stage-8-harvest-timing.md)
9. [Harvest execution and quality grading](stage-9-harvest-execution-and-quality-grading.md)
10. [Sale economics by quality grade](stage-10-sale-economics-by-quality-grade.md)
11. [Storage: ideal, rot by condition, spoilage-to-price](stage-11-storage-and-spoilage.md)
12. [Unsellable and failed output](stage-12-unsellable-and-failed-output.md)
13. [Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md)

## Verification

See [`verification.md`](verification.md) for the trace checklist, coverage of every
named §4 symbol, gate roll-up, and the explicit statement of what was **not** executed.
