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

