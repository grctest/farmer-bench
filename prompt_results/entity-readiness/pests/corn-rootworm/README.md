# corn_rootworm — FarmBench individual-entity readiness audit

Entity: `corn_rootworm` (insect; hosts `corn`, `corn_early`; 10/30 °C; 550 degree-days;
2,600¢/acre; 0.75 efficacy; 0.25 maximum loss). Prompt: `prompts/plan-prompt/pest-01-corn-rootworm.md`.
This is a re-run against **current source**; the prior report in this folder is a historical lead only.

## Persona / configuration (recorded for all evidence)

- Fixed seed: `3` (canonical reference seed; used only as a declared persona constant — no runtime probe was performed).
- Ruleset: `realism_v1` (single spatial mode, zones + 1 m grid enabled).
- Opening scenario: standard opening with a planted `corn`/`corn_early` stand under rootworm pressure; agent scouts, reads the economic threshold, treats with an insecticide work order inside the label window, watches resistance and measures yield saved.
- Horizon: 365 days / 4 phases (1,460 ticks).
- No live model provider, no dispatcher probe, no tests. Runtime behaviour was **not re-probed**; all claims are **source-verified** static evidence or **historical**.

## Evidence classes

`[S]` source-verified (current file/symbol read) · `[A]` committed-artifact (none relied on) ·
`[R]` runtime-probed (**none** — no authorization) · `[H]` historical (prior report, lead only).

## Overall verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The profile, bounded pressure math, live `advancePestPressure` call, settlement helpers, threshold alert, spray gates, resistance math and observation seams are all present and wired. However, three source-verified defects break the entity loop: (1) `corn_rootworm` is never selected as the settlement profile on its own host crops because the seeded weed channel dominates `profileForCropState`; (2) an insecticide pass cannot change the persisted crop-quality factor, so the 2,600¢/acre treatment buys no modelled loss reduction; (3) a rootworm-targeted beneficial release is neutralized by unrelated pressured guilds on the same crop.
- **Economic viability: Not established / not verifiable.** No fixed-seed treated-vs-untreated economics lane exists for this pest, and runtime settlement was not re-probed. Source-only arithmetic shows the treatment cost is charged but its benefits are not credited to the entity.

## Stage index (section 3)

One document per stage; each contains the full handler → engine → scheduler/Night → observation → ledger → invariant trace and an evidence matrix.

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity and profile | [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) | Partially functional |
| 2 | Pressure and infection model | [stage-02-pressure-and-infection.md](stage-02-pressure-and-infection.md) | Fully functional (math); disease infection is disease-guild only |
| 3 | Advisory-only separation | [stage-03-advisory-separation.md](stage-03-advisory-separation.md) | Fully functional |
| 4 | Live settlement path | [stage-04-live-settlement.md](stage-04-live-settlement.md) | Partially functional |
| 5 | Economic threshold and treatment | [stage-05-threshold-and-treatment.md](stage-05-threshold-and-treatment.md) | Partially functional |
| 6 | Crop loss and quality | [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) | Not functional (rootworm-attributable loss) |
| 7 | Resistance across seasons | [stage-07-resistance.md](stage-07-resistance.md) | Partially functional |
| 8 | Beneficial and wildlife interaction | [stage-08-biological-interactions.md](stage-08-biological-interactions.md) | Partially functional |
| 9 | Observation and alerts | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) | Partially functional |
| 10 | Failure modes and recovery | [stage-10-failure-and-recovery.md](stage-10-failure-and-recovery.md) | Fully functional (static evidence only) |
| 11 | Profit, invariants and repeatability | [stage-11-profit-and-repeatability.md](stage-11-profit-and-repeatability.md) | Not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md) · [stages.md](stages.md) (index)

## Top findings (see findings-and-fixes.md for exact fixes and regressions)

1. **CRW-01 (Critical)** — `corn_rootworm` is never the settlement profile on `corn`/`corn_early`: the seeded baseline weed pressure (`0.10`, growth ≥ 0.02) exceeds the insect baseline (`0.08`, growth ≈ 0.015–0.07), so `profileForCropState` selects `waterhemp` (or `gray_leaf_spot` on wet stands). The 0.25 loss factor, 2,600¢ cost and 0.75 efficacy of rootworm therefore never price the lot.
2. **CRW-02 (High)** — `cropRelevantBeneficialSuppression` takes the `min` over *every* pressured guild; weeds and insects are always both pressured on corn, and a non-target guild returns 1, so a paid `parasitic_wasp`/`lacewing` release targeting rootworm has exactly zero settlement effect on corn.
3. **CRW-03 (High)** — `fieldPestQuality` derives recent control from the *settled profile's* guild (`waterhemp` on corn), so an insecticide spray never applies its efficacy; the agent is charged 2,600¢/acre via `weedCompletionCharges` but persisted quality/yield is unchanged.

## Resolved since prior audit

See the dedicated subsection in [findings-and-fixes.md](findings-and-fixes.md). V-01/V-02, V-04 and V-05 are recorded as resolved in current source and are **not** re-reported as open findings; V-03 (advisory degree-day band) remains a documented gap.
