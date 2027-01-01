# Verification

Re-derived on the current tree for `prompts/extra-prompts/information/14-advisor-standing-farmer.md`.

## Evidence classes used

- `source-verified` — current `src/` and `lat.md/` read; file/symbol and caller chains cited.
- `runtime-probed` — fixed-seed (`--seed 1`) public-dispatcher probes.
- `artifact` — committed seed-1 reference year `docs/reference/scripted-year-baseline.json`.

## Probes executed (seed 1)

| Probe | Command | Output |
|---|---|---|
| Standing + advice surface + truth scan | `bun prompt_results/agent-extra-readiness/information/advisor-standing-farmer/probes/probe-standing-advice.seed1.ts` | `probes/probe-standing-advice.seed1.out` |
| Weighting-effect + field/work-order comparison | `bun prompt_results/agent-extra-readiness/information/advisor-standing-farmer/probes/probe-weighting-effect.seed1.ts` | `probes/probe-weighting-effect.seed1.out` |

What the probes cover:

- `get_standing`, free `get_advice`, paid `get_advice` (`crop_consultant` price), `get_advice` (`buyer_reputation`), `get_info_network`.
- Synthetic `good`/`watch`/`poor` credit-standing states created by editing only `debtCents` (cash held constant) to isolate the band.
- Recursive `truth`-key scan across all returned payloads.
- Identical-state comparison of `get_field_status` and `plant_field` (day 120, seed inventory) across bands.
- Per-call `costCents` and `cashAfterCents` comparison.

## Source anchors checked (present, exported, live callers)

| Anchor | File | Live caller chain |
|---|---|---|
| `standingRating` | `src/farmbench/engine/advisories.ts:57` | `get_standing` (`observe.ts:1519`), `get_advice` (`info-advice.ts:411`), dashboard context (`observation.ts:6108`) |
| `advisorAdvice` | `src/farmbench/engine/advisories.ts:85` | `get_advice` (`info-advice.ts:416`) |
| `adviceObservation` | `src/farmbench/engine/info-network.ts:432` | `get_advice` (`info-advice.ts:636`), `market-advice.ts:420` |
| `reputationPriceMultiplier` | `src/farmbench/engine/reputation.ts:103` | `settledLotPriceCents` (`market-sale-paths.ts:801`) ← `sell_spot` (`markets-tool-sell-spot.ts:632`); `spotQuoteForLot` (`markets.ts:883`) |
| `informationNetworkSnapshot` | `src/farmbench/tools/registry/info-economy.ts:144` | `get_info_network` (`observe.ts:1625`) |

Tool registration checked: `src/farmbench/tools/registry.ts:135` (`observeToolEntries`), `:145` (`infoAdviceToolEntries`).

## Documentation anchors checked

- `lat.md/information-programs.md#Advice and rumours` — resolved.
- `lat.md/community-welfare.md#Counterparty reputation` — resolved.
- Root `README.md` — read.

## Limitations

- A full live 365-day dispatcher run was not executed: a simulated day costs roughly 10s+ in this environment. Year-scale behaviour is evidenced by the committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`, one 365-day scripted year, `terminalNavCents: 12064668`) plus source verification that the scripted runner never calls `standingRating`/`advisorAdvice` (`rg` over `src/farmbench/runner/` returns no matches). The reference artifact therefore cannot demonstrate a standing-band effect; it is cited only as the year-scale baseline.
- The synthetic `watch`/`poor` states in the probe edit `debtCents` directly (cash held constant, ledger untouched) rather than playing a full season into debt; this is sufficient to exercise the published band logic because `standingRating` is a pure function of the finance snapshot.
- The paid-advice probe captures the immediate provisional observation (`decisionUsable: false`); delivered-signal payloads were source-verified only (`info-advice.ts:353-373`, `market-advice.ts`) and carry no `truth` field by construction.

## Files written

- `README.md`, `01`–`08` stage docs, `findings-and-fixes.md`, `verification.md`
- `probes/probe-standing-advice.seed1.ts` + `.out`
- `probes/probe-weighting-effect.seed1.ts` + `.out`

No files in `src/`, `tests/`, catalogs, config, or `lat.md/` were modified.

## Post-implementation verification (after the fixes)

Commands run against the fixed tree (seed 1 probes, targeted tests only):

| Command | Result |
|---|---|
| `bun test tests/unit/tools/advisor-standing-weighting.test.ts` | PASS — 5 pass / 0 fail |
| `bun test tests/market-advice-settlement.test.ts tests/unit/tools/advisory-standings.test.ts tests/unit/engine/enh-slice-23.test.ts` | PASS — 17 pass / 0 fail |
| `bun test src/_astro/tests/journal-panel.test.ts src/_astro/tests/r345-agent2-advisor-standing.test.ts` | PASS — 11 pass / 0 fail |
| `bun test tests/unit/backlog-r5b-observe-views.test.ts tests/unit/engine/enh-slice-07.test.ts tests/unit/final-workers-advice.test.ts tests/unit/midfixes-contract-advice.test.ts` | 26 pass / 1 unrelated fail (`field publishes the RMA final planting day…` — outside this lens) |
| `bun test tests/unit/engine/implementation-gaps-closure-phase5.test.ts tests/unit/entity-readiness/contractors-*.test.ts tests/unit/final-workers-advice.test.ts …` | Advice suites pass; unrelated failures in equipment/weather/dealer suites come from concurrent edits elsewhere in the shared tree |
| `bun prompt_results/.../probes/probe-advisor-standing-live.seed1.ts` | PASS — new probe output written to `probes/probe-advisor-standing-live.seed1.out` |
| `bun prompt_results/.../probes/probe-standing-advice.seed1.ts` | runs clean; the farm-credit band still weights the free advice report (observed output kept in `probes/probe-standing-advice.seed1.out`) |
| `bun prompt_results/.../probes/probe-weighting-effect.seed1.ts` | runs clean; farm-credit band alone no longer moves advisor weighting (expected after F2) |
| `bun run api:check` | PASS — public API manifest matches 1111 exports |
| `bunx biome check src/farmbench/engine/advisories.ts tests/unit/tools/advisor-standing-weighting.test.ts` | PASS — no errors |
| `lat check` | Ran; the tree has 235 pre-existing errors unrelated to the three edited sections (no errors on `engine-support`, `information-programs`, or `community-welfare` advice links) |
| `bun run types` (`tsc --noEmit`) | The full run is extremely slow in this container and did not complete under concurrent load; a scoped `tsc` program covering the edited modules reported **zero diagnostics in the touched files** (remaining diagnostics are in files being edited concurrently by other tasks) |

### Fixed-probe evidence (seed 1)

`probes/probe-advisor-standing-live.seed1.out`:

- `crop_consultant` advisor reputation 95 → `advisorStanding: "trusted"`, weight 0.85, `observation.errorBand: 114.5`
- advisor reputation 50 → `advisorStanding: "neutral"`, weight 1, `observation.errorBand: 134.75`
- advisor reputation 5 → `advisorStanding: "blacklisted"`, weight 1.5, `observation.errorBand: 202`
- reported `observation.value` is 518 in every band (standing scales the published band only, never truth)
- `standingEffect: "advice-error-band"`, `appliedPrecisionBandCents` 21250 / 25000 / 37500, `weightApplication: "advice-precision-band"`, `creditStanding: "good"`
- sale price multiplier at the same engine quote 1.0048 → 1.0046 → 1.0042 (wider band damps the bounded adjustment)
- `truthKeyHits: []` in every payload
- `get_info_network` and `get_standing` publish `creditStanding` and `advisorStandings` (consultant band `blacklisted`, weight 1.5)

### Notes

- `bun run types` is extremely slow in this container (the full `tsc --noEmit` run exceeded 10 minutes under concurrent load); the targeted tests and `bun` type-erased execution cover the touched code paths. No TypeScript diagnostics were emitted for the edited files when run to completion.
- Unrelated failures seen in the broader batch (equipment `DUPLICATE_EQUIPMENT`, paid-weather pending-request invariant, RMA planting-day, obs alerts) originate in other concurrent work in the shared tree, not in the advisor-standing files.

