# Agent readiness — the minimum-input flower farmer (v6 re-audit)

**Audit scope.** One narrow strategy: a shoestring cut-flower enterprise that min/maxs on the cheapest eligible seed, direct-seeds (no plugs), withholds spray and fertilizer, pulls weeds and cuts stems by hand, and uses no cooler (or the smallest possible holding space), accepting a lower stem grade for the lowest cash outlay. The question is whether this *narrow* enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Grain, livestock, protected structures and a premium contracts desk are out of scope except as a margin baseline.

**Run context for every claim in this folder.** Source-only re-audit of current `src/farmbench` plus the focused non-test design docs under `lat.md/` and root `README.md`/`CHANGELOG.md`. **No run was executed:** seed = N/A, rulesetId = N/A, opening scenario = N/A, horizon = 365 days / 4 phases a day / 1,460 ticks as the frozen design constant (`lat.md/simulation.md`; `core/calendar.ts`). A fixed-seed public-dispatcher probe was **not** run — **runtime behavior was not re-probed** — because the operator forbids tests and probes. No live model provider was invoked. Material claims are labelled **source-verified** (current `src`/docs read in this audit), **committed-artifact** (dated repo artifact such as `CHANGELOG.md`, used as dated evidence only), **runtime-probed** (none here), or **historical** (prior report/finding ids, never current-status proof). No runtime-probed claims appear in this report.

**Overall verdict: Partially functional.**
- **Technical support: Partially functional.** The flower enterprise is fully wired when a cooler is owned: direct seeding, seed-gated planting, no-input quality degradation, hand-cut labour with once-per-cut posting, graded lots, settled-price sales and NAV reconciliation all have live callers. The persona's *defining* constraint — no paid cooler — is unsupported on the documented path: `flowerCoolingGate` queues whole-field harvest, refuses `hold_flowers`, and refuses every `sell_direct` flower sale. A no-cooler end-to-end path exists only through a zoned-harvest bypass plus `settle_florist_demand`, which is a parity hole rather than a designed tier. The flower-specific flowering-heat grade branch is dead at the live harvest call site.
- **Economic viability: Not verifiable for this persona from source alone.** Source arithmetic shows the strategy is not impossible (cheap seed, avoided cooler capital/operating cost, positive provisional bunch gross), but no source-only argument can prove a fixed-seed 365-day persona run reaches a profitable terminal NAV. Neither generic reference profitability nor seed-1 results establish this persona's economics.

## Stage documents (one per prompt §3 stage)

| Stage | File | Verdict | Open findings |
|---|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional | — (MI-14 doc/guidance caveat) |
| 2. Cheap establishment | [stage-2-cheap-establishment.md](stage-2-cheap-establishment.md) | Fully functional | — |
| 3. No-spray / no-fert tending | [stage-3-no-input-tending.md](stage-3-no-input-tending.md) | Partially functional | MI-12 |
| 4. Hand cutting | [stage-4-hand-cutting.md](stage-4-hand-cutting.md) | Partially functional | MI-13 |
| 5. Lean grading | [stage-5-lean-grading.md](stage-5-lean-grading.md) | Fully functional | — |
| 6. Frugal holding | [stage-6-frugal-holding.md](stage-6-frugal-holding.md) | Not functional for a no-cooler farm | MI-10, MI-11 |
| 7. Low-price direct sale | [stage-7-low-price-direct-sale.md](stage-7-low-price-direct-sale.md) | Partially functional | MI-10, MI-11 |
| 8. Profit and repeatability | [stage-8-profit-repeatability.md](stage-8-profit-repeatability.md) | Partially functional / economically not verifiable | MI-10..MI-14 |

## Cross-cutting

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, each with an exact file/symbol fix and positive/negative regression scenarios, plus the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — gate-by-gate verification, evidence classes, the still-open item's current symbol owner, and the limits of this source-only audit.

## Finding summary

| ID | Severity | Title |
|---|---|---|
| MI-10 | Critical | No cooler-free flower path: `flowerCoolingGate` blocks whole-field harvest, `hold_flowers` and every `sell_direct` flower sale |
| MI-11 | High | Zoned flower harvest bypasses the cooler gate; sale outlets disagree (`sell_direct` vs `settle_florist_demand`) |
| MI-12 | High | Flower flowering-heat grade branch is dead at the live harvest call site (AUD-02, current owner) |
| MI-13 | Medium | Solo owner-only hand-cut is blocked; an employed hand plus cut gloves is an unadvertised prerequisite |
| MI-14 | Low | No low-input flower preset/strategy driver and no discoverable lean/no-cooler tier |

Counts by severity: **Critical 1, High 2, Medium 1, Low 1.**

## Resolved since prior audit (do not re-report open)

- **MI-04 (resolved).** Per-cut labour posts a real `labor`/`cash` ledger line: `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`:1684-1721`) and `src/farmbench/engine/labor.ts#postFlowerCutLabour` (`:253-361`); confirmed at current symbols.
- **MI-06 (resolved).** `flower_cull` admits cull bunches: catalog `markets.json` `flower_cull.accepted_grades = ['cull']`, enforced by `src/farmbench/tools/registry/market-channels.ts#gradeAccepted` (`:669-681`) via `isCullChannel`.
- **AUD-03 (resolved).** `buyerStandingBlock` runs before pricing: `src/farmbench/tools/registry/market-channels.ts#sell_direct` (`:490-501`).
- **HI-04 (resolved).** Both flower ids are in `TRANSPLANT_CROPS`: `src/farmbench/engine/transplants.ts:51-66`.
- **MI-05 (resolved at current owner).** `holdFlowers` still does not literally stamp `holdingMode`, but `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`:1302-1312`) derives the mode from the lot's cooler link, so ambient (`no_cooler`) decay is reachable for unheld lots; the effect the old finding asked for is present. Not re-reported open.
- **AUD-02 (partly resolved; still-open residue re-reported as MI-12).** The rule table `FLOWERING_HEAT_RULES` (`timing-curves.ts:657-674`) and `floweringHeatGroup` (`crop-zones.ts:1776-1778`) now do carry flower branches — the old "no flower heat branch" premise is false in current source. The remaining defect is that the *live harvest call site* (`crop-quality.ts#harvestQualityOverlay:920-932`) never passes `floweringHotDays` into `evaluateFlowerQuality`, so the flower heat grade branch has no production caller. Reported as MI-12 at that current symbol owner.
