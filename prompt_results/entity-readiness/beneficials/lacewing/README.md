# Lacewing (`lacewing`) - entity readiness audit

- Prompt: `prompts/plan-prompt/beneficial-02-lacewing.md`
- Output folder: `prompt_results/entity-readiness/beneficials/lacewing/`
- Evidence basis: source-first against the current working tree, plus the design docs directly under `lat.md/` (non-test), `README.md` and `CHANGELOG.md`. No `bun test`, no check chain, no live model provider and no dispatcher probe were run. **Nothing in this report is runtime-probed.**
- Prior reports were consulted only after the source-first findings were formed. Their IDs (`BEN-W1`..`BEN-W4`) are preserved where the finding still holds; new findings continue at `BEN-W5`.

## Fixed audit scenario (recorded, not run)

| Parameter | Value |
|---|---|
| Seed label | `beneficial-02-lacewing` |
| Ruleset | `realism_v1` (the default run-manifest ruleset) |
| Opening | `buildStartingState(loadCatalogBundle())`: one field `F-001`, 40 acres, 10,000,000¢ opening cash, clock year 0 day 1 morning |
| Stand | soybean planted day 130 (May 10 planting-window opening), stage `vegetative` |
| Release | `lacewing` on `F-001`, day 140; cost 40 × 2,200 = 88,000¢ |
| Control | a second 40-acre soybean field with the same stand and no release. The opening has one field, so this is a source-level counterfactual, not an opening-state fact. |
| Horizon | 365 days, four phases per day |

Every number below that depends on this scenario is arithmetic over source constants. It is not a measured outcome.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The profile, the `release_beneficials` entry, the per-acre charge, the active-only cap, the settlement seam (`fieldPestSuppression` -> `fieldPestQuality`), the observation and the invariants are all source-verified as wired. The persisted-lot path leaves book value and an expense unposted, an emptied lot blocks later releases, and several disclosures overstate what settlement applies.
- **Economic result: Not established.** No runtime probe. On the quality channel alone the source-derived best case is a fraction of a percent of seasonal yield (roughly $4-6/acre at catalog ceilings) against a $22/acre release; only a discontinuous grade-band crossing could reverse that, and nothing establishes it for this entity.

## Stage index

| # | Document | Verdict | Findings |
|---|---|---|---|
| 1 | `stage-01-identity-profile.md` | Pass (Low gaps) | BEN-W14, BEN-W15, BEN-W16 |
| 2 | `stage-02-release-action-cost.md` | Partial | BEN-W4, BEN-W5, BEN-W6, BEN-W9, BEN-W10, BEN-W17 |
| 3 | `stage-03-suppression-seam.md` | Pass for the settlement path; partial disclosure | BEN-W3, BEN-W11 |
| 4 | `stage-04-pest-interaction.md` | Source-verified path; effectiveness not runtime-probed | BEN-W1, BEN-W7 |
| 5 | `stage-05-expiry-repeatability.md` | Partial | BEN-W2, BEN-W8, BEN-W13 |
| 6 | `stage-06-observation-alerts.md` | Pass (advisory-labelled) with Low gaps | BEN-W3, BEN-W14, BEN-W18 |
| 7 | `stage-07-failure-modes.md` | Partial | BEN-W6, BEN-W12, BEN-W17 |
| 8 | `stage-08-profit-invariants.md` | Technical partial; economics not verifiable | BEN-W1, BEN-W5 |

## Finding index

| ID | Severity | Summary |
|---|---|---|
| BEN-W1 | Medium | No committed end-to-end regression proves a release changes settled quality/yield |
| BEN-W2 | Low | The paid 35-day window is truncated at the year boundary |
| BEN-W3 | Low | Release view / tool suppression is a first-target potential factor, not the settlement factor |
| BEN-W4 | Low | Per-acre cash band is charged on top of a per-each input lot |
| BEN-W5 | High | Consumed lot keeps `valueCents` and posts no inventory→expense ledger entry |
| BEN-W6 | Medium | An emptied lot blocks later releases (`findIndex` matches quantity 0) |
| BEN-W7 | Medium | Guild-aggregate narrowing credits suppression when the target pest is not the pressured one |
| BEN-W8 | Low | A release is not bound to a stand/crop and survives termination/replant |
| BEN-W9 | Low | `beneficial` is admitted by the schema but the field handler never reads it |
| BEN-W10 | Low | `inventoryLotId` is admitted but ignored; only `lotId`/`lot_id` select a lot |
| BEN-W11 | Low | `lat.md` credits `beneficialFieldFactor` as the settlement path; it is advisory |
| BEN-W12 | High | A release after `close_period` throws a plain `TypeError` and becomes a harness fault |
| BEN-W13 | Low | A broad-spectrum insecticide silently deletes active releases with no notice |
| BEN-W14 | Low | Provisional provenance is an opaque id; confidence/tolerance are never published |
| BEN-W15 | Low | `MIN_SUPPRESSION` can never bind for any published profile and is not published |
| BEN-W16 | Low | The crop gate counts provisional pest profiles that settlement excludes |
| BEN-W17 | Low | `INSUFFICIENT_INVENTORY` names neither the blocking lot nor the recovery |
| BEN-W18 | Low | The persisted release record omits cost, lot, provenance and target pests |

Severity counts: **Critical 0 / High 2 / Medium 3 / Low 13** (total 18).

## Evidence classes

- **source-verified** - read directly in the current `src/` tree.
- **committed-artifact** - catalog JSON, committed tests, `lat.md` documents, `CHANGELOG.md`.
- **runtime-probed** - none in this audit.
- **historical** - `CHANGELOG.md` history and prior audit reports; dated evidence, not proof of current behaviour.

## Scope

Only the single `lacewing` release and the pests it suppresses (`soybean_aphid`, `corn_rootworm`) are audited. Greenhouse releases, spray chemistry, labour and crop economics appear only where the field release directly depends on them.
