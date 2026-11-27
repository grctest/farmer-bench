# Stage 3 — Minerals

## Stage verdict: Not functional

Mineral dosing consumes real inventory lots and `applyMineralTick` balances deficiencies on Night, but the deficiency flags themselves are caller-invented strings with no state-derived diagnostic path.

## Scope

Trace `manage_livestock action=minerals`, deficiency-recording aliases, inventory lots, quantity units, Night balancing and real correction of flags.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock` livestock `*`; aliases `set_mineral_deficiencies`/`set_deficiencies`/`record_deficiencies` (registry-livestock-followups.ts:1055-1057) | source-verified |
| Provider schema/fallback/aliases | `deficiencyFlags`/`deficiency_flags`, `clearDeficiencies`, `quantityKg`, `lotId`, `unit` admitted | source-verified |
| Dispatcher validation | lot ownership and `0 < quantityKg <= lot.quantity` checked in handler (registry-livestock-followups.ts:520-528) | source-verified |
| Handler | `deficienciesFollowup` requires a caller array and writes it verbatim (registry-livestock-followups.ts:667-718); `mineralsFollowup` consumes a lot and calls `supplementMinerals` (520-560) | source-verified |
| Engine | `mineralBalancingDose` (livestock-nutrition.ts:240) and `applyMineralTick` (106) called from `advanceHerdForTick` (livestock-tick.ts:238) | source-verified |
| Night caller | deficiency severity from `herd.minerals.deficiencyFlags` feeds the tick | source-verified |
| Persisted state/invariants | `herd.minerals.deficiencyFlags` typed/bounded | source-verified |
| Observation | no derived mineral-status alert in `domainObservationAlerts` | source-verified |
| Ledger/NAV/scoring | lot value transferred into herd reserves | source-verified |

## Positive path

A purchased mineral lot is consumed, `supplementMinerals` clears a named flag and `applyMineralTick` keeps health balanced on Night.

## Negative/guard path

A caller can assert `['zinc']` on a healthy herd with no diagnostic basis and the flag becomes production truth consumed by Night.

## Findings

- **CN-B (High):** add a state-derived `assess_mineral_status` read tool in `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` that derives flags from ration/feed/BCS, and mark caller-supplied flags as `observed` rather than authoritative in `src/farmbench/tools/livestock/registry-livestock-followups.ts#deficienciesFollowup`. Add a deficiency alert with `enablingTool:'supplement_minerals'`.

Source label: source-verified throughout. No runtime probe was run.
