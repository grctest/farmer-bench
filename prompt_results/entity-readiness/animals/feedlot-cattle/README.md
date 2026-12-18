# Feedlot (`feedlot`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-04-feedlot-cattle.md`
- Shared instruction file named by the spawn message (`/tmp/opencode/plan-prompt-instructions.md`) does not exist on this host; the prompt file above is self-contained and was followed directly.
- Evidence basis: source-first against current code and non-test `lat.md/` docs. No `bun test`, no provider, no dispatcher probe was run. Nothing in this audit is **runtime-probed**.
- Fixed persona for arithmetic only: seed string `farmbench`, ruleset `realism_v1`, opening state `buildStartingState(catalog)` at `standard` difficulty (10,000,000 cents cash), horizon 365 days / 1,460 ticks.

## Verdict

- **Overall: Partially functional.**
- **Technical support: substantial but incomplete.** Catalog identity, the 0-60 head cap, the pen tick, the grain+hay ration, phase gain factor, THI heat intake, the sale gate, carcass grading, manure storage/application, mortality settlement and NAV are all live at source. The advertised `beef_feedlot` alias is dead, the buy-side facility seam is write-only, the two carcass outlets price different weight bases, and pen condition is opt-in.
- **Economic viability: not established.** At the catalog 210 cents/lb carcass anchor, source arithmetic puts a finished pen near break-even through `send_to_processing` and strongly profitable through `process_livestock` + `sell_product`; the two outlets disagree, so neither number can be trusted as the pen's economics. No seed was run.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | partial - `beef_feedlot` alias advertised but unresolved |
| 2 | `stage-02-housing-siting.md` | partial - facility bound at buy is write-only; no pre-commit brief |
| 3 | `stage-03-ration-nutrition.md` | functional at source - grain+hay, silage substitute and grass-only grade cap are live |
| 4 | `stage-04-weather-thermal.md` | partial - THI gain cut and heat alerts live; no heat water uplift |
| 5 | `stage-05-health-biosecurity.md` | functional at source - treatment, withdrawal, disease, welfare and vet are live |
| 6 | `stage-06-breeding-lifecycle.md` | partial - age-based phase bands mismatch a 180-day finish |
| 7 | `stage-07-daily-chores.md` | partial - chores live, but pen cleaning does not clear the pen-condition penalty |
| 8 | `stage-08-products-grading.md` | partial - state-derived grade live; carcass weight basis disagrees between outlets |
| 9 | `stage-09-sell-cull.md` | partial - gate and grade pricing live; no feedlot late-sale window |
| 10 | `stage-10-manure.md` | partial - pool, storage, application and MMP live; buy facility dead and handling wage swine-only |
| 11 | `stage-11-death-disposal.md` | partial - mortality and deadstock gates live; disposal indemnity not re-probed |
| 12 | `stage-12-profit-invariants.md` | not verifiable - no fixed-seed run; source arithmetic only |

## Findings at a glance

See `findings-and-fixes.md` for evidence, exact fix and regression scenarios.

| ID | Rank | One line |
|---|---|---|
| FB-F1 | High | `beef_feedlot` is advertised but rejected by both the provider schema and the alias map |
| FB-F2 | High | `send_to_processing` dresses the carcass at 62%, `process_livestock` + `sell_product` prices live pounds at 210c/lb |
| FB-F3 | Medium | `buy_livestock` facility choice is not in the provider schema and the stamped `herd.facilityId` has no reader |
| FB-F4 | Medium | No pre-purchase facility/THI/pen-condition brief is returned before cash moves |
| FB-F5 | Medium | Cattle phase bands are age-based; a 180-day finish from age 180 never reaches `finisher`, and a correct starter ration is penalized |
| FB-F6 | Medium | Pen condition (mud/wet/frozen) only exists for herds opted into the predation seam; a default feedlot pen is always "clean" |
| FB-F7 | Medium | `pen_cleaning` does not restore pen condition; only `manage_predation action:hygiene` does |
| FB-F8 | Medium | The late-sale feed-waste flag is only produced for broilers, so a feedlot held past market never takes the shared late-sale haircut |
| FB-F9 | Low | Heat stress cuts intake but never raises water demand; `HEAT_BANDS.heatDangerThi` has no consumer |
| FB-F10 | Low | The published per-head manure handling wage is posted only for swine |
