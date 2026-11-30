# Gate 4 — Propagating

Lost deterrence reaches protected herds, neighbors, carcasses, workers, and liabilities through real coupling paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_predation` links up to 4 guardian herds per protected herd | `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Registration/availability predicate | Assignment bounded by `MAX_GUARDIAN_HERDS` (4, single-sourced from cap) and de-duplicated | `src/farmbench/engine/predation.ts#MAX_GUARDIAN_HERDS`; `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP` |
| Handler | `assignGuardian` is the only writer of `guardianHerdIds` | `src/farmbench/engine/predation.ts#assignGuardian` |
| Engine mutation | Assigned-guardian contributions combine multiplicatively into the risk product | `src/farmbench/engine/predation.ts#assignedGuardianReduction` |
| Scheduler/Night caller | Night posts bounded kills as death movements, so disposal clocks still see them | `src/farmbench/engine/predation.ts#advancePredationNight` |
| Persisted state | Kills, uncollected-carcass attractance (up to +0.5), disposal method, and hygiene multipliers persist | `src/farmbench/engine/predation.ts#uncollectedCarcassCount`; `src/farmbench/engine/predation.ts#DISPOSAL_METHODS`; `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` |
| Observation/alert | Predation risk view and alerts disclose cause, affected ids, and enabling tools | `src/farmbench/engine/predation.ts#predationRiskView`; `src/farmbench/engine/predation.ts#predationAlerts` |
| Recovery action | Priced controls (fence, penning, lighting, permitted trapping) plus reassignment | `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS`; `src/farmbench/engine/predation.ts#installPredatorControl` |
| Buyer/disposal gate | MISSING — no kennel/yard fire or feed/fuel spill writer reaches dog health, siting, or liability | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` (generic `barn_fire` only; see findings GD-03) |
| Ledger/NAV settlement | Kill, disposal, and bite-liability cash posts once through the ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/wellbeing-system.ts#postGuardianDogLiability` |

Verdict: Partial — all livestock/neighbor/worker/liability paths live; fire/spill propagation is MISSING
Evidence class: source-verified
