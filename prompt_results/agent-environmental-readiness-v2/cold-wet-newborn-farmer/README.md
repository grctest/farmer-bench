# Agent environmental readiness — cold-wet newborn farmer (renewed 2026-11-30)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is cold/wet weather, dry bedding, brooders and creep zones deciding neonatal survival. No live provider, test suite or `bun test` run was used.

Evidence labels: **[source-verified]**, **[committed-artifact]**. Re-verified against current source: the inert-creep-zone finding is resolved; five findings remain, detailed in `findings-and-fixes.md`.

Overall verdict: **Assessments are live and wired into the nightly tick, but the agent-facing surfaces disagree with them.** Creep zones now cover tracked newborn cohorts (former H2 resolved). Five findings remain: a 2-day vs 7-day bedding window, poultry-only brooders, whole-herd cold-wet loss, boolean-only risk reads, and truncatable neonatal notices.

## Stage index

1. [Orientation](stage-1-orientation.md) — cold/wet forecast, young stock, protection inventory.
2. [Cold-wet assessment](stage-2-cold-wet-assessment.md) — `assessColdWetNewborn`.
3. [Bedding and dry zones](stage-3-bedding-and-dry-zones.md) — discipline and upkeep.
4. [Brooders](stage-4-brooders.md) — coverage and losses.
5. [Creep zones](stage-5-creep-zones.md) — piglet access and shelter.
6. [Mortality settlement](stage-6-mortality-settlement.md) — losses vs protection.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
