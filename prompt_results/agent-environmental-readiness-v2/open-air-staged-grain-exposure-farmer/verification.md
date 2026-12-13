# Verification

## Method

- Source-only audit of `/workspace/farmer-bench` at the current checkout. No game run, no
  dispatcher probe, no live model provider, no test suite and no full check chain.
- Design intent read from `lat.md/crops.md`, `lat.md/machinery-labor.md`,
  `lat.md/weather.md`, `lat.md/finance.md` and `README.md`.
- Every finding is traced to a file and symbol. Runtime behavior is **not re-probed**.

## Checks performed

| Check | Result |
|---|---|
| `openAirExposureLossBu` is called on a production path | Yes: `grainNightShrinkLoss` <- market Night pass |
| Uncovered/vermin multipliers reach the loss | Yes, as constants 1.5 and 1.4 |
| Multipliers come from persisted stage state | No: no cover/vermin state exists (OAS-01) |
| Covering or vermin-control tool exists | No (OAS-01) |
| Rain affects staged loss | No (OAS-02) |
| Wet-bin rate applies per hour | Yes for stored lots; staged branch bypasses it (OAS-03) |
| Night writer posts the loss once | Yes, one `losses`/`inventory` posting per Night when > 0 |
| Night writer regrades the lot | Yes: aged grade and settlement grade stamped |
| NAV agrees with the shrink | Yes: inventory value is rewritten before `computeNav` |
| Agent readout agrees with the Night writer | No (OAS-04) |
| Staged lots are visible and labelled | No (OAS-01/OAS-04) |
| Covered vs uncovered counterfactual exists | No (OAS-07) |

## Not verified

- Exact bushel and cash delta for a rain night versus a covered/bin night (needs two
  controlled arms).
- Whether a replay/resume of the Night phase can double-post the shrink (no runtime
  probe).
- Any end-to-end claim about the harvest-to-storage flow in a live season.
