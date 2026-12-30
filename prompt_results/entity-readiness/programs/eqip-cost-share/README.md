# EQIP cost-share — program entity audit (`eqip`)

Static audit of the FarmBench `eqip` conservation cost-share program for agentic
readiness, re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/program-08-eqip-cost-share.md`.

## Fixed audit configuration

| Item | Value | Evidence class |
|---|---|---|
| Seed | `1` (runner default, `src/farmbench/runner/scripted.ts:955`) | source-verified |
| Ruleset | `realism_v1` (only `RulesetId`, `src/farmbench/engine/state/advanced-systems-state.ts:18`) | source-verified |
| Opening scenario | `buildStartingState(loadCatalogBundle())` — one leased 40-ac parcel `home_place_40`, one field `F-001` (40 ac) | source-verified |
| Horizon | 365 days, 1,460 ticks, 4 phases (`morning`/`afternoon`/`evening`/`night`) | source-verified |
| Runtime probe | **none** (no fixed-seed dispatcher probe; `runtime-probed` not claimed) | — |

## Verdict

**Partially functional** — the EQIP path is live and state-bound for most of the
loop (preapproval marker, field/practice binding, 50% share, CRP stacking
conflict, one scheduled receivable settled once by `grantReceiptsNight`), but the
"preapproval must precede practice work" gate is evadable, the cost basis is
over-broad, and the conservation gate, practice scope and allocation band are
only partially enforced. Runtime behaviour was **not** re-probed.

- **Technical support result:** EQIP is exposed (`COST_SHARE_DEFINITIONS.eqip`
  + `apply_grant` + `apply_eqip_preapproval`), reachable from `F-001`, and
  settles through one state-bound path; coverage is partial because the
  retroactive-preapproval loophole (EQ-03, High) and cost-basis overreach
  (EQ-02, High) break two documented gates, and the calibrated lag, conservation
  gate, practice scope and allocation helper diverge from the published terms.
- **Economic result:** the 50% share is derived from state/practice cost, never
  a caller-declared amount; the settlement is once-only and reaches cash and
  NAV through `receivables`. The published lag band (60–120 days) is not what is
  paid (live tool pays the band minimum, 60 days), and the fallback path prices
  50% of a synthesized band cost. Not re-probed at runtime.

## Stage verdicts (section-3 stages)

| Stage | Result | Headline evidence (all `source-verified`) |
|---|---|---|
| 1. Program identity | Partial | `COST_SHARE_DEFINITIONS.eqip` has share 50, lag 60 (band min), per-acre rate 3,800 (band midpoint), conflicts `crp`; **no practice scope field exists** (EQ-07). |
| 2. Preapproval | **Not enforced** | `apply_grant` returns `PRACTICE_BEFORE_APPROVAL` only when no preapproval exists **at claim time**; `apply_eqip_preapproval` never checks for completed work, so a retroactive preapproval succeeds (EQ-03, High). |
| 3. Conservation gate | Partial | `evaluateExtendedProgram` returns `CONSERVATION_NONCOMPLIANCE`, but the live flag only inspects `crp_planting` violations, unscoped by year (EQ-06); the gate does not inspect the specific practice. |
| 4. Stacking conflict | Functional (over-broad) | `programStackingConflict` includes `eqip:crp` and both `apply_grant` and `evaluateExtendedProgram` fire it; the conflict is farm-wide, not acreage-scoped (EQ-10). |
| 5. Payment and provenance | Partial | Single state-derived share posts after the live lag; receivable is created and settled once by `grantReceiptsNight`; lag diverges from the band (EQ-01) and the cost basis is over-broad (EQ-02); `allocateExtendedPrograms` is advisory-only (EQ-04). |

## Report contents

- [stage-1-program-identity.md](stage-1-program-identity.md)
- [stage-2-preapproval.md](stage-2-preapproval.md)
- [stage-3-conservation-gate.md](stage-3-conservation-gate.md)
- [stage-4-stacking-conflict.md](stage-4-stacking-conflict.md)
- [stage-5-payment-and-provenance.md](stage-5-payment-and-provenance.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method and evidence classes

Every material claim is labelled `source-verified` (read from the current tree),
`committed-artifact` (a test or reference file in the tree), `runtime-probed`
(none in this pass) or `historical` (prior audit context). Source-derived
arithmetic proves impossibility or agreement; it does not prove a dispatcher
path succeeds at runtime. Committed tests are dated evidence, not a runtime
result.

