# Stage 12 — Profit, invariants, repeatability and the predation-seam proof

This is the decisive test and it fails: `predationRisk` computes a guardian reduction from a walk stamp on the herd being evaluated, and that stamp can only be written on a `working_dog` herd. No path carries the dog's presence into a guarded sheep/cattle flock's `predationRisk` or realized kill events, so a dog changes no protected-enterprise loss figure. Technical loops work; the economic purpose does not.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Buy, predation, species-chore and sale tools all registered once; no duplicate registrations found. | [S] |
| Reachable | A correct agent can buy dogs, register predation on a protected herd, install controls and walk dogs. | [S] |
| Executed | Night passes `advancePredationNight` and `advanceSpeciesChoresNight` run (labor-system.ts:600,605). | [S] |
| Effective | **No cross-herd effect.** `guardianWalkReduction(herd)` is called with the *evaluated* herd; only a dog herd can carry the stamp. Protected herds get reduction 0. | [S] |
| Observable + recoverable | Risk view and alerts disclose numbers, but the number cannot reflect a dog guarding another herd; misleading. | [S] |
| Settled + durable | Costs settle (40,000¢ buy, 800¢ walk, optional 60,000¢ install); avoided loss settles nowhere. | [S] |
| Repeatable + economical | Second cycle repeats identical no-benefit result. Source arithmetic proves cost > benefit (benefit = 0). | [S] |

## Controlled comparison (source-derived, not runtime-probed)

| Arm | Setup | Predicted `predationRisk` reduction on a guarded sheep herd |
|---|---|---|
| 0 dogs | No dog herd, no walk stamp | 0 — baseline risk `risk * carcasses * attractant` |
| 1–4 walked dogs | Dog herd bought and walked; protected herd registered/installed | **still 0** — `predationRisk` filters `guardian_dog` controls and reads the protected herd's own (absent) walk stamp |
| Dead/unworked dog | Dog head 0 or stale walk | still 0 on protected herd; dog's own herd keeps stale-informed reduction |

The required direction/magnitude ("more dogs ⇒ lower protected-herd losses") is not implementable through any current caller. This is an advertised-capability-dead finding, not a calibration issue.

## Full trace

- **Public tool / action + exact schema.** `buy_livestock`, `register_species_detail`, `perform_species_chore`, `manage_predation register/install/risk`, `get_herd_status`. All go through `TOOL_REGISTRY` (`:380`), `availableToolsForState` (`:498`), `validateToolArgs` (`tool-validation.ts:39`), `normalizeToolArgKeys` (`registry-types.ts:276`), `invokeTool` (`dispatcher.ts:798`).
- **Registration / availability predicate.** No duplicate `guardian_dog` tool registrations; `manage_predation` advertises `guardian_dog` as a control id; `perform_species_chore` advertises `walk_guardian_dogs` but its schema omits `choreId`.
- **Handler.** `installPredatorControl` (`predation.ts:365`) and `performSpeciesChore` (`species-husbandry.ts:169`) are the two candidate writers of dog-related state.
- **Engine mutation.** Walk writes `herd.predation.guardianWalkDay` on the **dog** herd only (`:289-290`); install writes a `guardian_dog` control on whichever herd is named (`:390-411`).
- **Scheduler / Night caller.** `advancePredationNight` iterates each herd and calls `predationRisk(seed, herd, clock)` (`predation.ts:497,525`). `predationRisk` at `:298-306` excludes `guardian_dog` from `controls` and adds `guardianWalkReduction(herd, clock)`. Because the evaluated `herd` is the protected herd, the dog-herd stamp is never read.
- **Persisted state + invariants.** `HerdPredationState.guardianWalkDay`, `controls`, events; `assertPredationState` (`invariants-livestock.ts:180`) validates shapes but not the cross-herd linkage. Walk-stamp freshness decays to 0 over 30 days (`species-husbandry.ts:361`).
- **Observation / alert.** `predationRiskView` (`:333-362`) publishes `guardianWalkEfficacyPct`; for a protected herd it is always 0, even with dogs present — misleading readout. `manage_predation action=risk` is the only place it surfaces; `buildObservation` uses `predationAlerts`, not the risk view.
- **Ledger / NAV settlement.** Costs: 40,000¢/head `livestock` debit, 800¢ `labor` debit, optional 60,000¢ `repairs` debit. No `receivables`/`livestock_sales` credit attributable to a dog. `scoreFarmRun` / `computeNav` carry `herd.valueCents` (an asset equal to purchase cost) but no avoided-loss delta.
- **Exact source symbols.** `predation.ts:264-315,333-362,492-603`; `species-husbandry.ts:263-296,349-370`; `labor-system.ts:600-605`; `registry.ts:380,498,520,586`; `dispatcher.ts:798,825`; `tool-validation.ts:39`; `registry-types.ts:276`; `zone-observability.ts:304`; `scoring.ts#scoreFarmRun`; `invariants.ts#assertStateInvariants`.
- **Evidence class.** [S]. Runtime not re-probed; no fixed-seed dispatcher comparison was run (not authorized). Committed reference artifacts ([A]) show only whole-farm NAV, not a dog-vs-no-dog counterfactual, so they cannot prove this seam.

## Verdict contribution

Technical support: partial (all mechanical loops settle, but the core protective link is dead). Economic viability: fails by source derivation — benefit is zero while costs are positive; no runtime success is claimed. Overall: **Partially functional**.
