# Flood waterlogging farmer readiness audit

Narrow-lens audit of FarmBench agentic readiness: prolonged rain ponds fields, blocks fieldwork and drowns crops, with drainage and flood playbooks deciding recovery, over a full 365-day season through the public tool surface.

- Seed: `--seed 1` (fixed-seed reasoning; no live model provider invoked).
- Scope: flood response and drainage only. No variety chasing, grain trading or livestock.
- Docs read: `README.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/environmental-systems.md`, `lat.md/crops.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

## Verdict

**Partial.** -> **Partial (revised).** Tile drainage really removes water and reopens fields, ponded ground is blocked through the WFPS/frozen trafficability gate (and the flood event itself now blocks work for the calibrated major-flood duration), and flood playbooks are exposed, auto-opened and stateful. The remaining gaps are the unreachable field-level replant completion path, pond depth not gating work orders, and flood magnitude not feeding ponding or playbook urgency.

Enhancement pass: 3 confirmed, 1 corrected (H-1 High -> Medium), 2 invalidated (H-2, L-1), 1 new (NEW-01) against the pre-enhancement report.

## Finding counts

Original: Critical 0, High 2, Medium 2, Low 2. Enhanced: Critical 0, High 0, Medium 3, Low 2.

## Stage documents

1. [Drainage and trafficability orientation](stage-1-drainage-trafficability-orientation.md)
2. [Rainfall ponding](stage-2-rainfall-ponding.md)
3. [Tile drainage relief and field reopening](stage-3-tile-drainage-reopening.md)
4. [Flood incident playbook response](stage-4-flood-playbook.md)
5. [Replant or write-off](stage-5-replant-writeoff.md)
6. [Profit](stage-6-profit.md)

Full severity-ranked list with exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
