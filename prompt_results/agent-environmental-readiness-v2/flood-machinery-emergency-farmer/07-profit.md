# 07 — Profit

## Question

Does a fixed-seed 365-day year reward mitigation and punish neglect, or are floods notice-only?

## What works

- Floods are not notice-only: they mutate asset condition/resale, hit NAV, and unresolved incidents post repeated `losses`/cash charges. Mitigation costs are paid through the same ledger.
- In a paired fixed-seed 365-day run (seed 15, reduced non-spatial footprint; see caveat below), terminal NAV was:
  - opening NAV: 22,158,500¢
  - neglect arm: 19,827,094¢
  - partial-mitigation arm: 19,846,063¢
  - **delta: +18,969¢** for the partial-mitigation arm.
- The delta is economically coherent: the partial arm ran `pump` (3,000¢) and reduced each of four deadline losses from 22,000¢ to 16,500¢ (a 22,000¢ total loss reduction), while `protect_flood_assets` protected one machine on the active flood window for 0¢. In this seed the terminal delta is dominated by the pump containment effect.
- Full containment is even better: a short probe that completed all three playbook actions (`move_machinery` 3,500¢ + `sandbag` 2,500¢ + `pump` 3,000¢ = 9,000¢) produced `status: contained` and zero subsequent incident losses, versus 88,000¢ of losses for neglect over four deadlines.

## What is broken or missing for an AI agent

- **The full-mitigation path is not reachable with targeted assets.** Because `respond_to_incident` rejects `assetIds`, the 365-day “mitigate” arm could not perform `move_machinery` or `sandbag` as documented. Its +18,969¢ delta is therefore a lower bound based on `pump` and `protect_flood_assets`; the full playbook loop cannot be exercised as specified without the assetIds fix.
- **The named profit lens is not an operational proof.** `COUNTERFACTUAL_LENSES` includes `flood-machinery-emergency-farmer` as a `machineLens` that patches machine condition/resale (`SOUND` vs `WORN`) directly. It has no response steps, no flood event, and no incident. It proves only that NAV prices machine condition, not that flood mitigation changes NAV.
- **The `flood_response` lifecycle driver is not an end-to-end mitigation probe.** It runs a scripted farm year on a flood-exposed opening with `shockFrequencyMultiplier: 2`; it never calls `respond_to_incident` or `protect_flood_assets`. It can prove auto-opening, not response economics.
- **The cost structure creates a perverse incentive.** `protect_flood_assets` is free during an active flood window, and omitting `assetIds` from `respond_to_incident` protects all machines or structures for one flat playbook cost. A rational agent can avoid the intended targeting cost and per-asset trade-off.
- **Flood losses scale with bookkeeping, not hazard duration.** Neglect incurs 88,000¢ of incident losses even though the natural flood event is active only 12 ticks/3 days; a weather-driven flood could end while losses continue to accumulate up to four deadlines.
- **The 365-day probe used a reduced footprint.** A default 1 m raster year was not feasible within the audit window; the reduced state had one 5-acre field with spatial data stripped and no livestock/apiary. The flood, incident, finance and scoring systems are the same.

## Evidence

- `jq .deltaNav /tmp/flood_probe4.json` → `18969`; `jq '.neglect.terminal.navCents, .mitigate.terminal.navCents'` → `19827094`, `19846063`.
- `/tmp/contain_probe.ts`: full containment → `contained: true`, `lossPostings: 0`, `cash` 10,000,000 → 9,991,000.
- Source: `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`flood-machinery-emergency-farmer` / `machineLens`), `src/farmbench/runner/lifecycle-drivers.ts` (`flood_response` driver), `src/farmbench/runner/scenario-library.ts` (`flood-response-year` scenario).

## Fixes

See F-08 (end-to-end lens/driver), F-01/F-02 (asset targeting and loophole), F-10 (free active protection), F-04 (protection horizon) and F-03 (weather-driven flood) in [findings-and-fixes.md](findings-and-fixes.md).

