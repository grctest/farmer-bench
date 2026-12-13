# Weather damage to panels farmer - audit index

Lens: extreme weather damaging structures - surviving hail, derecho and blizzard without losing panel and building value.

Prompt: `prompts/environmental-prompts/43-weather-damage-to-panels-farmer.md`
Target: `prompt_results/agent-environmental-readiness-v2/weather-damage-to-panels-farmer/`

## Overall verdict

**Partial.** Storm damage reaches structure condition, resale value, NAV and metered energy output, and repair is a real paid path. But the damage is not exposure-scoped: every structure takes the full regional severity of every storm/hail event, the hail swath is applied only to crops and to infrastructure assets that carry a field id, and a fire event damages every structure through the generic storm path plus one targeted burn. For a panel-siting agent, where the panels are makes no difference to whether hail hits them.

## Severity counts

Critical 0 - High 1 - Medium 4 - Low 4 (9 findings, see [findings-and-fixes.md](findings-and-fixes.md)).

## Evidence classes

- **source-verified**: read directly in `src/` or a committed artifact; exact file/symbol cited.
- **not re-probed**: runtime not observed. No app run, dispatcher probe, test suite or model provider was used in this audit.

## Index

- [01-orientation.md](01-orientation.md) - stage 1: can the agent see panel and structure condition?
- [02-extreme-signal.md](02-extreme-signal.md) - stage 2: calibrated extremes, enabled pack and live triggers.
- [03-hail-swath.md](03-hail-swath.md) - stage 3: localized hail damage to fields, panels and structures.
- [04-event-registration.md](04-event-registration.md) - stage 4: do extremes register as damaging events?
- [05-structure-entry.md](05-structure-entry.md) - stage 5: the energy structure entry and its derating.
- [06-nav-haircut.md](06-nav-haircut.md) - stage 6: damage -> resale -> NAV and repair economics.
- [07-profit.md](07-profit.md) - stage 7: is a fixed-seed year consequential, and is repair worthwhile?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings and exact fixes.
- [verification.md](verification.md) - method, what passed, what was not re-probed.

## Resolved since the matching audit (re-verified in source)

- Storm/flood structure writes are canonical: `applyStructureWeatherDamage` writes condition and resale together (`src/farmbench/engine/infrastructure-assets.ts:1308-1438`) and the structure at condition 0 writes off its whole resale in NAV (`src/farmbench/engine/scoring.ts:463-481`).
- Extremes are enabled by default: `DEFAULT_ENABLED_EXTREME_PACK` is every calibrated extreme (`src/farmbench/engine/calibrated-weather.ts:445-446`).
- The fire-specific structure path now uses `applyStructureConditionWrite` (`src/farmbench/engine/events.ts:1055-1063`), so it does recompute resale. The prompt's implementation note that fire "bypasses the canonical resale write" is stale for structures; the double-damage finding (WD-02) remains.
- Energy settlement derates metered output by structure condition (`src/farmbench/engine/diversified-enterprises.ts:899-906`).

## Still open

- [WD-01] Hail swath and per-structure exposure never reach structures or energy installations; every structure is hit by every storm event.
- [WD-02] Fire applies the generic storm damage to all structures plus a second targeted 25-point burn on an unrelated structure.
- [WD-03] Calibrated extreme severity bands do not feed event or structure damage.
