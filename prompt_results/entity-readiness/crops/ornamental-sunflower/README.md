# Audit: Ornamental/sunflower cut flowers (`sunflower_flowers`) — re-run against current source

**Overall verdict: Partially functional.** Technical support: **Partially functional** — the distinct crop, bloom-stage cut, bunch/florist unit, pollination boost and cold chain are live, but immediate post-cut cooling is optional, the cut counter is not observable, and a flower-only dried-bunch line exceeds the stated no-processing scope. Economic result: **Not verifiable** — no fixed-seed probe; 5,400 bunch/ac × 900¢/bunch is a paper gross.

## Auditor persona and evidence boundary

- Seed `farmbench-entity-audit-ornamental-sunflower`, ruleset `standard`, opening scenario `standard`, horizon 365 days. `runtime-probed: NOT RUN`; no `bun test`, check chain or live provider.
- Source-first re-derivation; prior folder text is `committed-artifact` evidence (2026-11-28) only.

## RESOLVED prompt premise

The prompt states `sunflower_flowers` does not exist and warns of an oilseed alias. **The absence no longer reproduces:** `CROP_IDS` includes the id (schemas.ts:60), `FLOWER_CROP_IDS` includes it (:68) and a complete catalog row exists. No alias routes it through oilseed bushel/test-weight/self-heating logic (`SEED_BUSHEL_CROP` excludes both flower ids; `bushelOnlyLotBlock` fails closed). The former Critical/High absence findings are **now-fixed**, not counted.

## Entity facts (source-verified)

- Catalog name `Ornamental sunflowers (cut stems)`; `category: flowers`, 6.7/38 °C, 720 °C-days `per_cut`, maturity at `flowering`, three Jul/Aug/Sep windows (5–25), 5,400 bunch/ac, 900¢/bunch, 18,000 seeds/ac, 0.86 stand, `pollination_effect: fs25_boosted`.
- 8 stems/bunch and 1.2 lb net weight (grain-handling.json#sunflower_flowers); florist_a/b/c/cull haircuts 0/0.08/0.22/0.65; `flower_cutter` crop scope includes both flower ids.
- `ROTATION_PATHOGEN_HOST_GROUPS` groups it with oilseed `sunflower` and `dry_bean` for Sclerotinia pressure; `canonicalPollinationFactor` reaches harvest value.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity — distinct from oilseed `sunflower` | Partially functional | stage-01-identity-distinct-from-oilseed.md |
| 2 | Site and soil | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition | Fully functional | stage-03-nutrition.md |
| 4 | Weather, pollination and bloom gate | Fully functional | stage-04-weather-pollination-bloom.md |
| 5 | Management practices | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Partially functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution, stem/bunch units and quality | Fully functional | stage-09-harvest-execution-and-grading.md |
| 10 | Sale economics by florist grade | Fully functional | stage-10-sale-economics-by-grade.md |
| 11 | Cold chain and decay | Partially functional | stage-11-cold-chain-and-decay.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-and-failed-output.md |
| 13 | Profit, invariants, repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **OS-01 (Medium)** — cooler now exists but no hard cooling gate at stem cut.
- **OS-02 (Low)** — prompt identity/cut count stale; absence premise historical.
- **OS-03 (Low)** — flower-only dried-bunch processing alias exceeds stated scope.
- **OS-04 (Medium)** — cut counter not published in `get_field_status`.

## Now-fixed items (not counted)

- Distinct crop id, no oilseed alias, Sclerotinia host group and live pollination boost (source-verified).
- Bloom-stage cut gate, bunch/florist grading and bushel refusal are live (source-verified).
- `flower_cooler` asset, cooling/capacity gates and `hold_flowers` now exist (source-verified; resolves old OS-01).

See `findings-and-fixes.md` and `verification.md`.
