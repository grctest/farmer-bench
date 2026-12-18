# Stage 3 — Tool surface

**Question:** do `get_advice`, `get_info_network` and `get_standing` surface both the band and the advice?

**Verdict: PARTIAL — only `get_advice` shows both; `get_standing` shows the band only; `get_info_network` shows neither.**

## Documented intent

- `lat.md/tool-catalog.md` (118): `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` sells information; `lat.md/information-programs.md:13` names `get_advice` as the enabling tool beside freshness alerts.
- `lat.md/information-programs.md#Advice and rumours` (15): `RumourItem` publishes `reliability` and `evidenceStrength`; `lat.md/web-client.md:924` describes a rumour board with a published reliability band.
- Lens: one public surface should expose the standing band together with the weighting actually applied.

## Source reality (source-verified)

| Tool | Route | Publishes band? | Publishes advice/weight? | Source |
|------|-------|-----------------|--------------------------|--------|
| `get_advice` | `observe/get_advice` (order 54) | Yes: `standing` (398, 734) | Yes: `lines`/`advice` (394–395) and `appliedWeighting` (399, 735) | `info-advice.ts:239–803` |
| `get_standing` | `observe/get_standing` (order 55) | Yes: `standing` (1432) plus `reputation` (1436), `community` (1437) | **No** `appliedWeighting`, no advice lines | `observe.ts:1414–1442` |
| `get_info_network` | `observe/get_info_network` (order 60) | **No** | **No** — `informationNetworkSnapshot` returns rumour count, flags, visits, sensors, subscriptions, scouting, trials, marketing plan, forecast submissions, catalogue | `observe.ts:1520–1535`; `info-economy.ts#informationNetworkSnapshot:144–182` |

`signalRef` reads (`info-advice.ts:313–343`) publish `standingBand` (341) for grounded topics such as `buyer_reputation` (`market-advice.ts:293–301`) but no advice weight. Rumours with reliability are published by `get_observation` via `seededBriefingRumours` (`observe.ts:351`), not by `get_info_network`.

## Live-caller chain (including callers)

- agent → `get_advice` → `standingRating` (379) + `advisorAdvice` (384) → payload (389–435 / 730–802).
- agent → `get_standing` → `standingRating` (1423) + `reputationReport` (1436) + `communityReport` (1437).
- agent → `get_info_network` → `informationNetworkSnapshot` (`info-economy.ts:144`).

## What works

- `get_advice` surfaces the band and the applied weighting number side by side, satisfying stage 3 for that tool alone.
- `get_standing` surfaces the band with the reputation/community trust reports.

## What is broken or missing for an AI agent

- An agent starting from `get_info_network` sees no standing band, no weighting and no advice; it must discover the other two tools.
- `get_standing` omits the weighting and the advice text, so it cannot show *what was applied*, only *what band exists*.
- `get_info_network` publishes `rumours` as a bare count (148), losing per-rumour `reliability` that `get_observation` does publish.

## How to fix

In `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` (144), import `standingRating`/`advisorAdvice` and add `standingBand`, `appliedWeighting` and the latest retained advice lines. Add `appliedWeighting` to `get_standing`'s data at `observe.ts:1431`. Optionally surface full `RumourItem[]` (with `reliability`) in the snapshot instead of a count.

See [F3](../findings-and-fixes.md#f3--medium-get_info_network-surfaces-neither-the-band-nor-the-advice-weighting).
