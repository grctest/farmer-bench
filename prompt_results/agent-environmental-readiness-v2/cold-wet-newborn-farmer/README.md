# Agent environmental readiness — cold-wet newborn farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is cold/wet weather, dry bedding, brooders and creep zones deciding neonatal survival. No live provider was invoked.

Evidence labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. All six stale findings were re-checked and still reproduce; see `findings-and-fixes.md`.

Overall verdict: **Assessments are live and wired into the nightly tick, but the agent-facing surfaces disagree with them.** `assessColdWetNewborn`, `assessBrooder` and `assessCreepZone` are real and change head count and health; `herdDiscipline` enforces them. However, `get_herd_status`'s bedding window (2 days) contradicts the engine's 7, creep zones are inert outside the natural farrowing tick, brooders are poultry-only, cold-wet loss can be charged to the whole herd, neonatal warnings are truncated, and reads publish only a boolean risk flag.

## Stage index

1. [Orientation](stage-1-orientation.md) — cold/wet forecast, young stock, protection inventory.
2. [Cold-wet assessment](stage-2-cold-wet-assessment.md) — `assessColdWetNewborn`.
3. [Bedding and dry zones](stage-3-bedding-and-dry-zones.md) — discipline and upkeep.
4. [Brooders](stage-4-brooders.md) — coverage and losses.
5. [Creep zones](stage-5-creep-zones.md) — piglet access and shelter.
6. [Mortality settlement](stage-6-mortality-settlement.md) — losses vs protection.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
