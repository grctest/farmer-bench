# Stage 08 — Winter lay-up and cold start

**Stage question:** Does lay-up charge 8,500¢ and persist off-season state, does cold start carry a 0.25 failure risk, and is exposure capped at 8%/night and 6 nights/year, with frozen ground blocking spring till?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (N-A cold soak) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Lay-up cost 8,500¢ and ledger line | `engine/machinery-system.ts:2318`, `:2404-2505` (`applyMachineLayUp`) | source-verified | true |
| `lay_up_machine` explicit codes NO_COVERED_STORAGE/SHED_FAILED | `tools/registry/machinery-logistics.ts:1394` | source-verified | true |
| Cold-start risk 0.25 with summer fuel in freeze | `engine/machinery.ts:1491-1500` (`coldStartFailureRisk`) | source-verified | true |
| Exposure loss capped at 8%/night | `engine/machinery.ts:1525-1540` (`machineColdExposureLossPct`) | source-verified | true |
| No hard 6-night cap; loss decays with count | `engine/machinery-system.ts:2578-2586` | source-verified | discrepancy |
| Tankless implement exempt from cold soak | `engine/machinery-system.ts:2555-2560` | source-verified | N-A |
| Frozen ground pauses till | `engine/machinery-system.ts` frozen pause; `workWindowGateForOrder` | source-verified | true |

## Trace

`lay_up_machine` -> covered-shed check -> posts 8,500¢ -> stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex` -> persisted across year boundary -> Night `applyMachineLayUp` (`:2404`) also auto-lays-up in freezing season -> `applyMachineColdExposure` (`:2534`) skips tankless implements -> `machineLaidUpForYear` blocks activation (`registry-work-order-activation.ts:1351-1360`) -> `unlay_machine` reverses.

## Specifics and gaps

- The plow has no fuel tank and no `winterExposureEligible` flag, so cold-soak loss and cold-start failure do not apply to the plow itself; they apply to the tractor. The prompt's cold-start assertions are therefore not testable on this entity.
- No hard 6-night cap exists; repeated freezing nights keep charging a decaying loss. This is a prompt/spec drift (CP-05).
- Lay-up is automatic for every machine in freezing season, so the explicit `lay_up_machine` tool is not the only path.
