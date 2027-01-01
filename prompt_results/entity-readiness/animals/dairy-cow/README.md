# The dairy cow (FarmBench individual-entity audit)

Static audit of the `dairy_cow` ("Dairy cow") livestock animal against
`prompts/plan-prompt/animals-07-dairy-cow.md`, re-derived from the current
`src/` and `lat.md/` trees on 2026-12-28, updated with implementation status on
2026-12-30.

## Verdict

**Fully functional at source level (post-implementation, 2026-12-30)** — all 12
findings from the 2026-12-28 audit are now resolved and covered by targeted
regression tests. The dairy cow loop (catalog → purchase → housing/tank → TMR →
heat → mastitis/SCC/HPAI → gestation/lactation/dry-off → milking → graded milk
settlement → cull → manure → settlement → invariants) is internally consistent.

- Technical support: **source-verified and regression-tested**; 0 open findings
  (the prior audit's 3 High, 5 Medium and 4 Low findings are all implemented and
  verified; see `findings-and-fixes.md#implementation-status-2026-12-30`).
- Economic result: **not re-probed.** The source-level economic defects that
  would have distorted realised milk revenue (F-01 full-pool dump at >4 °C on
  collection, F-02 split mastitis withdrawal, F-03 split SCC cutoffs) are
  fixed; no fixed-seed 365-day profitability claim is made.
- Evidence class: **source-verified** plus targeted regression tests run in this
  pass; no runtime 365-day dispatcher probe was executed.
- Original audit verdict (2026-12-28): **Partially functional** — superseded by
  the implementation pass; the original audit evidence below is retained.

## Findings at a glance

| Id | Severity | Summary |
|---|---|---|
| F-01 | High | Warm tank (>4 °C) dumps the entire collected milk pool at `collect`; the graded 4–9 °C `tankDumpShare` applies only in the tick and at sale |
| F-02 | High | Two mastitis-withdrawal authorities: `manage_dairy treat_mastitis` posts 16 ticks (4 d) while `manage_livestock treat mastitis-antibiotic` posts 96 ticks (24 d) |
| F-03 | High | Three SCC cutoffs disagree: collect dumps at 400k, settlement rejects at 750k, calibrated penalty band is 350–500k; the 500–750k reject tier is unreachable |
| F-04 | Medium | Calibrated withdrawal band helpers (`injectableWithdrawalDays`, `medicatedFeedWithdrawalDays`, `milkDiscardHours`) have no live caller; no medicated-feed 5–7 d rule is actionable |
| F-05 | Medium | Dairy cow has no forward-looking heat-window alert (only layer/feedlot/broiler); current-day THI/heatDanger is published but no enabling-tool alert |
| F-06 | Medium | `herdWelfare` excludes dairy tank temperature and dairy stall/bedding cleanliness (bedding scored only for litter species) |
| F-07 | Medium | `husbandry_task task=milking` is record-only; actual milk collection neither records the milking care duty nor drives the care ledger |
| F-08 | Medium | Wood curve at the calibrated midpoint peak (92.5 lb/day) yields ~23,453 lb over 305 d, below the advertised 24,500–26,500 lb RHA band |
| F-09 | Low | `dairyPeakYieldKgForHerd` averages all active dairy records state-wide (ignores `record.herdId`) |
| F-10 | Low | Manual dry-off stamps `lactationDay: 305` while the Night dry-off path leaves it at 245 — two end-of-lactation state conventions |
| F-11 | Low | `set_milking` (2x/3x) and chore names are not advertised in the `manage_livestock` description |
| F-12 | Low | Prompt drift: catalog milk is 19 ¢/lb (not 42 ¢/lb) and `BREEDING_WINDOWS` is keyed by species class `cow`, not `dairy_cow` |

Details, exact fixes and positive/negative regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

**Implementation status (2026-12-30): all 12 findings F-01–F-12 are implemented
and verified** (F-01 and F-05 were already remediated in the current tree and
now have dedicated regression coverage; the rest are fixed in this pass). See
the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and the command log in
[verification.md](verification.md).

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

- [verification.md](verification.md) — anchor resolution, evidence-class
  ledger, source-derived arithmetic checks.

## At-a-glance stage outcomes

| Stage | Outcome | Class |
|---|---|---|
| 01 Identity / acquisition | source-verified with F-09/F-12 notes | source-verified |
| 02 Housing / siting | source-verified; F-01/F-06 defects | source-verified |
| 03 Ration / nutrition | source-verified; complete loop | source-verified |
| 04 Weather / thermal | source-verified; F-05 alert gap | source-verified |
| 05 Health / biosecurity | source-verified; F-02/F-03/F-04 defects | source-verified |
| 06 Breeding / lifecycle | source-verified; F-08/F-10 defects | source-verified |
| 07 Daily chores | source-verified; F-07/F-11 defects | source-verified |
| 08 Products / grading | source-verified; F-01/F-03/F-12 | source-verified |
| 09 Sell / cull | source-verified; F-03/F-04 | source-verified |
| 10 Manure / byproducts | source-verified | source-verified |
| 11 Death / disposal | source-verified | source-verified |
| 12 Profit / invariants | technical source-verified; economic not probed | source-verified |

## Method

- Evidence classes: `source-verified` for every claim; no `runtime-probed`
  claim was made.
- Every prompt-named symbol anchor was checked for file presence, declaration,
  export status and identifier occurrences across `src/`.
- Every cited `lat.md/` path was checked against the current tree.
- No `bun test`, full check chain, live model provider or fixed-seed dispatcher
  probe was run (no operator authorization for a probe).
