# The beef cow-calf operator (FarmBench individual-entity audit)

Static audit of the `beef_cow_calf` ("Beef cow-calf") animal for
`prompts/plan-prompt/animals-03-beef-cow-calf.md`, re-derived from the current
`src/` and `lat.md/` trees on 2026-12-28.

## Verdict

**Fully functional** — all 10 findings from the 2026-12-28 audit are now
implemented and verified with targeted regression tests (see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)
and [verification.md](verification.md)). The cow-calf loop is enforced end to
end at source and regression level: catalog → purchase (age recorded) → ration →
breeding/gestation → calving (assisted kit consequential) → disease/withdrawal →
weaning → culling (including `aged_cow`) → sale → manure (housing capture
share) → settlement.

Verification limit: no fixed-seed 365-day dispatcher runtime probe or
profitability result was produced in this pass; the economic result remains
unprobed and no profitability claim is made. That is a verification limit, not
an open source defect.

### Original audit summary (2026-12-28, retained)

Static audit of the `beef_cow_calf` ("Beef cow-calf") animal for
`prompts/plan-prompt/animals-03-beef-cow-calf.md`, re-derived from the current
`src/` and `lat.md/` trees on 2026-12-28.

- Technical support: **source-verified** for the core loop; 10 open findings
  (1 High, 6 Medium, 3 Low); 0 anchor files/symbols missing.
- Economic result: **not re-probed.** No fixed-seed 365-day run was executed and
  no seed/ruleset/opening scenario was assembled. No profitability claim is made
  from the opening scenario or reference artifacts.

Evidence class of the original pass: **source-verified only**; `runtime-probed`
is absent and `committed-artifact` is used only to note that committed tests
exist. The implementation pass added targeted regression tests on 2026-12-30.

## Findings at a glance

| Id | Severity | Summary |
|---|---|---|
| F-01 | High | `parturition (assist)` writes `lambingKitReady`; no engine reader changes the dystocia roll |
| F-02 | Medium | Beef cow-calf has no forward-looking THI heat-window alert |
| F-03 | Medium | 450-day breeding-age gate cannot fire for a purchased beef herd (no age recorded) |
| F-04 | Medium | Breed handler's rebreeding-interval gate reads lifetime age, not the calving stamp |
| F-05 | Low | `get_calf_quote` is registered but documented nowhere in `lat.md/` |
| F-06 | Low | Prompt's `#callVetLivestock` anchor points at the importing module, not the declaring one |
| F-07 | Medium | Sire `weaning_weight`/`yearling_weight` EPDs never reach the live per-head growth call |
| F-08 | Low | `get_cull_quote` honours caller weight/class/months while advertising a state-derived quote |
| F-09 | Medium | Confined-vs-pasture manure capture share is a dead seam; tick books the full 25 kg/head/day |
| F-10 | Medium | Old-age (lifespan 2,920 d) mortality has no live consumer for beef cow-calf |

Details, exact fixes and positive/negative regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

## Stage reports

- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-housing-siting.md](stage-02-housing-siting.md)
- [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md)
- [stage-04-weather-thermal.md](stage-04-weather-thermal.md)
- [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md)
- [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-products-grading.md](stage-08-products-grading.md)
- [stage-09-sell-cull.md](stage-09-sell-cull.md)
- [stage-10-manure.md](stage-10-manure.md)
- [stage-11-death-disposal.md](stage-11-death-disposal.md)
- [stage-12-profit-invariants.md](stage-12-profit-invariants.md)

## Cross-cutting artefacts

- [verification.md](verification.md) — anchor resolution, cited files, lat.md
  references, evidence-class ledger.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact
  file/symbol fixes and regression scenarios.

## Method

- Source-first: current `src/farmbench/**` and the non-test `lat.md/` docs were
  read before any prior audit artefact.
- No `bun test`, no full check chain, no live model provider, no dispatcher
  probe were run (no explicit operator authorization was provided for a
  fixed-seed probe).
- Every position below is a file path and source symbol; the evidence class is
  recorded per row in each stage's evidence matrix.
- `prior/` and `probes/` were left untouched (neither exists in this folder).
