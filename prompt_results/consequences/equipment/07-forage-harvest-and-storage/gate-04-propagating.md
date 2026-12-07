# Gate 4 — Propagating

Verdict: **Partially verified**.

| Spread path | Mechanism | Symbol | Evidence |
|---|---|---|---|
| Forage lot → herd | feed value from lot quality | `alfalfaForageQuality`, `forageMaturityFeedFactor` (`engine/crop-quality.ts`) | source-verified (symbols exist) |
| Wet bale → structure | combustion spread to barn/shed condition + liability | `applyStorageCombustionNight` (`engine/infrastructure-assets.ts:2849-2918`) | source-verified |
| Forage field → next crop | cover termination / rotation credit | `terminateIntercrop`, `rotationQualityCreditEligibleSuccessor` | source-verified (symbols) |
| Implement → shared tractor capacity | power-unit hours | `workingMachineId` (`engine/machinery-system.ts`) | source-verified (symbol) |

Exact herd-ration and cover-legacy propagation was not traced end-to-end; marked not re-probed.
