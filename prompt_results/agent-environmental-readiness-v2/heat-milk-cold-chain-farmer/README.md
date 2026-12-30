# The heat-milk-cold-chain farmer — agentic readiness audit

Audit of the FarmBench dairy bulk-tank cold chain through the public tool surface over a 365-day season (fixed seed `1`). Prompt: `prompts/environmental-prompts/26-heat-milk-cold-chain-farmer.md`. Re-derived from current source on 2026-12-28; remediation implemented and verified on 2026-12-30.

## Verdict

**Pass — the tank-warming cold chain is live, graded, consequential and its night-emergency, mitigation, observation, settlement and counterfactual surfaces are now consistent.** All twelve findings (F1–F12) in [findings-and-fixes.md](findings-and-fixes.md) are implemented and verified; no blockers remain.

- Technical support: `dairyTankTick` → `nextTankTempC` → `tankDumpShare` → `tankDumpNotice` → `finalizeHerdTick` is wired into the Night herd pass with the run's `tMaxC` (including the active heat-dome uplift); `manage_dairy` exposes `bind_tank`, `cool_tank`, `service_cooler`, `get_dairy_status` and all four mutate persisted state and post cash. A 2-tick `cooler_failure` event warms 3 → 6 → 9 °C, and a paid `service_cooler` now ends the active event so the purchased capacity takes effect.
- Economic result: in a fixed-seed probe (seed `1`), a 12-cow dairy herd's bulk tank warmed 3 → 5 → 6.8 → 8.4 → 9.8 °C on day 210 (`tMaxC 27.4`) under a default 1.5 °C/tick cooler and dumped 1,200 units that night; a `service_cooler` sized to 27.4 °C plus a fresh `thermostat` calibration held the tank at 3.0 °C all day (0 dump). One day of 12-cow production sold for 18,066 cents (935 lb at ~19.3 ¢/lb), so a full dump costs roughly a full day's milk revenue.
- Remediated gaps: `resolve_night_emergency kind=cooler_failure` is now gated on an active event and posts the real per-herd dump loss; `get_observation` and `get_herd_status` resolve the bound-tank cooler capacity; `collect` settles the graded warm-tank partial dump with a ledger loss; notice enabling tools, heat-dome ambient, dairy observation tools, SCC copy, per-pound dump loss and the cold-chain lens all use the same authorities.

## Evidence classes

- `source-verified` — read in the current `src/` or `lat.md/` tree.
- `runtime-probed` — exercised against the current engine with seed `1` in an ephemeral Bun probe (no live model provider, no repository mutation).
- `runtime-observed` — value printed by a probe.

## Report contents

- [verification.md](verification.md) — anchors checked and probe reproductions.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol-level fixes.
- [01-orientation.md](01-orientation.md) — ambient heat, tank state, cooling capacity and early risk signals.
- [02-tank-warming.md](02-tank-warming.md) — `dairyTankTick`, ambient wiring and rise across a day.
- [03-dump-decisions.md](03-dump-decisions.md) — `tankDumpNotice`, forced dumps and what is actually removed.
- [04-quality.md](04-quality.md) — quality discounts and how warmed/dumped milk is scored.
- [05-mitigation.md](05-mitigation.md) — cooling actions and whether they mutate state.
- [06-settlement.md](06-settlement.md) — milk sales, revenue and the realised cost of dumps.
- [07-profit.md](07-profit.md) — does a fixed-seed year reward cold-chain management?

## Primary sources

- Design: `lat.md/livestock.md` (Dairy and processing), `lat.md/crops.md` (Yield and harvest — postharvest fallback), `lat.md/enterprise-economics.md` (Chains and sale paths), `lat.md/weather.md` (Daily weather), `lat.md/tool-domains.md` (Schema fallbacks), `lat.md/tool-catalog.md`, `README.md`.
- Engine: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/labour-management.ts`, `src/farmbench/engine/labor-system.ts`.
- Tools: `src/farmbench/tools/registry/animal-care.ts` (`manage_dairy`), `src/farmbench/tools/livestock/registry-livestock.ts` (`collect`, `manage_livestock`), `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`sell_product`), `src/farmbench/tools/registry/labor.ts` (`resolve_night_emergency`), `src/farmbench/tools/registry/foundation.ts` (`get_herd_status`), `src/farmbench/tools/input-schema-fallbacks.ts`.
- Evidence lane: `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`heat-milk-cold-chain-farmer`).

## Headline findings

| Severity | Finding |
|---|---|
| High | `resolve_night_emergency kind=cooler_failure` is ungated, fabricates a 1-unit loss per dairy herd and zeroes every dairy bucket. |
| High | No action ends an active `cooler_failure` event; `service_cooler` bought during the event does nothing. |
| High | `get_observation` / `get_herd_status` publish `coolerCapacityCPerTick: 0` from the raw seam, contradicting `get_dairy_status`. |
| Medium | `collect` dumps the entire 4–9 °C bucket with no ledger loss while the sale path grades partial dumps. |
| Medium | Pushed-notice map sends `WARM_TANK` → `manage_storage` and `COOLER_FAILURE` → `repair_infrastructure_asset`. |
| Medium | Heat-dome uplift is not passed to the livestock weather read, so a dome never raises tank ambient. |
| Medium | The `heat-milk-cold-chain-farmer` lens is a synthetic lot-value patch, not a cold-chain counterfactual. |

