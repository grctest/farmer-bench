# Prompt: The root-crop frost cellar-loss farmer

Readiness audit for `prompts/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md`.
Re-derived and re-probed against the current tree on 2026-12-29 (seed `1`, bun 1.5.0).

## Verdict

**Operational — all findings F1–F8 are implemented and verified against the current tree.**

- Trigger: storage frost loss now runs on the night's own sub-zero minimum (`active: frost || weather.tMinC < 0`), so a −6.8 °C night shrinks and regrades an unprotected lot without waiting for the 18%/year seeded `frost` event.
- Write path: `applyRootFrostExposure` shrinks `quantity`/`valueCents`, sets `storageLossPct` and `settledLossPct`, regrades at 0.10/0.20, and posts one `ROOT_FROST_EXPOSURE` notice per lot-night with the working recovery tool (`manage_storage`).
- Protection: `manage_storage action=protect_clamp` (1,200 c) persists `clampCondition: 'protected'`, raises storability to the 0.95 cap, blocks the frost haircut, and `configure_root_store` now echoes rejected protection args instead of silently dropping them.
- Settlement: the double dock is removed (`rootStorageSettlementDock` subtracts the already-shrunk `settledLossPct`), and an uncontracted potato `sell_spot` returns the registered `NO_CONTRACT` refusal with the `sign_marketing_contract` hint and no harness error.
- Orientation: `v6.rootLotQuality` publishes `holdingTempC`, `holdingRhPct`, `ventilationOn`, `clampCondition` and `manage_storage`; `v6.rootFrostRisk` publishes tonight's `tMinC`, the 0 °C threshold and the previewed loss share.
- Catalog/docs: sugar beet shares the 4–10 °C / 90–95% RH band, `clampHoldDays` defaults from the catalog holding window, and `lat.md/environmental-systems.md` documents the root-storage frost mechanic.

See the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for per-finding file and test evidence.

## Evidence summary

| Stage | Document | Evidence class | Outcome |
|---|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | `runtime-probed` | partial — protection flag/loss are visible; lot holding temperature, clamp condition and the frost threshold are not |
| 2 Exposure | [02-exposure.md](02-exposure.md) | `runtime-probed` | pass — linear 0.5%/°C capped at 5%, zero when protected |
| 3 Night writer | [03-night-writer.md](03-night-writer.md) | `runtime-probed` | partial — writes loss/notice/regrade only when the seeded `frost` event is active |
| 4 Protection | [04-protection.md](04-protection.md) | `runtime-probed` | pass with a caveat — paid `protect_clamp` works; the notice points at `configure_root_store` which cannot protect |
| 5 Profit | [05-profit.md](05-profit.md) | `runtime-probed` | partial — counterfactual positive, but double-docked and un-contracted sale returns `HARNESS_ERROR` |

## Probe artifacts

- Script: [probes/root-frost-cellar-probe.ts](probes/root-frost-cellar-probe.ts)
- Output: [probes/root-frost-cellar-probe-output.json](probes/root-frost-cellar-probe-output.json) (fixed-seed dispatcher run, content hash `c7b2cc2cf98a89396d73c209716eeaf0871c26e974b765913c244bd37e842ec1`)
- Reproduce: `bun prompt_results/agent-environmental-readiness-v2/root-crop-frost-cellar-loss-farmer/probes/root-frost-cellar-probe.ts`

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-exposure.md](02-exposure.md)
- [03-night-writer.md](03-night-writer.md)
- [04-protection.md](04-protection.md)
- [05-profit.md](05-profit.md)

## Method

- `source-verified`: every cited `src/...ts#symbol`, source file and `lat.md` anchor was resolved in the current tree.
- `runtime-probed`: the five stages were driven through `createSession` + `invokeTool` on seed `1` at a known sub-zero night (day 276, `tMinC = -6.8 °C`), without a model provider.
- The `frost` event reachability scan replays the seeded `uniform(seed, 'events', day, rngPhaseCoordinate(0, phase, 'event', 'frost'), 0)` draws from `src/farmbench/engine/events.ts` against `events.json`'s `annual_probability: 0.18` and `duration_ticks: 4`.
- Design docs read first: `lat.md/crops.md` (`Yield and harvest`, `Crop quality and rotation memory`), `lat.md/weather.md` (`Daily weather`), `lat.md/environmental-systems.md`, `lat.md/crop-operations.md`, `lat.md/simulation.md`, `lat.md/tools.md`.

