# Verification

## Method

- Source-only audit of `/workspace/farmer-bench` at the current checkout. No game run, no
  dispatcher probe, no live model provider, no test suite and no full check chain.
- Design intent read from `lat.md/livestock-systems.md`,
  `lat.md/environmental-systems.md`, `lat.md/weather.md` and `README.md`.
- Every finding is traced to a file and symbol. Runtime behavior is **not re-probed**.

## Checks performed

| Check | Result |
|---|---|
| Load accumulates on graze and is persisted | Yes: `grazePaddock` + `rotate_pasture` |
| Load is validated (finite, 0..1) | Yes: `assertPaddock` |
| Load decays on rest days | No on the nightly path; only a one-time 7-day decay on vacate (GRL-01) |
| Long rest reaches the floor | No (GRL-01) |
| Readout shows load/floor/rest days | Yes |
| Readout shows days grazed | No (GRL-03) |
| Load reaches herd tick | Yes: `parasiteLoadForHerd` in `livestock-tick.ts` |
| Load changes intake/yield | Yes: `intakeFactor` |
| Load changes health | Yes: `healthPenaltyPerDay` |
| Load changes mortality | Yes: `PARASITE_CONSEQUENCE_MORTALITY_SHARE` |
| Load reaches value/NAV | Yes: realized loss and livestock NAV bucket |
| FEC test reads paddock load | No (GRL-04) |
| Drench reduces paddock load | No (GRL-06) |
| Withdrawal respected at sale | Yes through `checkLivestockSaleAllowed`; 48 vs product-default ticks differ |
| Paired heavy-graze vs rest lens | No (GRL-07) |

## Not verified

- Exact cash and NAV delta of heavy grazing versus rotation.
- Whether the one-time 7-day rest is always applied exactly once on vacate (no runtime probe).
- Any end-to-end claim about `rotate_pasture` or `manage_livestock action=drench` in a live
  season.
