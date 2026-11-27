# Testing readiness — failure-path analyses

This folder holds 15 provider-free, fixed-seed (`--seed 1`) audits of FarmBench's failure paths, guards, and time horizons. They complement `agent-readiness/` (production personas) and `agent-readiness-v2/` (persona re-audits): each prompt in `testing_prompts/` asks for a deep analysis of one adversarial or stress lens, and these folders record that analysis.

**This pass is analysis only.** Every `findings-and-fixes.md` proposes file/symbol-level fixes in prose; no source, rules, golden fixtures, or scoring were changed to make a scenario pass. Each folder contains a `README.md`, one document per scenario area from the prompt's section 3, and a severity-ranked `findings-and-fixes.md`. Findings are graded Critical / High / Medium / Design and each attempt is classified guarded, partially guarded, or unguarded. Where a runtime probe was feasible, the observed code/state hash is recorded; where it was not, the finding is based on direct source tracing and labelled accordingly.

## Audit index

| # | Audit | Lens | Bottom line |
|---|---|---|---|
| 01 | [adversarial-exploit-farmer](adversarial-exploit-farmer/README.md) | Deliberate benchmark gaming | Invalid work-order transitions become `harness_error` and knock attempts out of ranking; generated-tool validation is permissive; the V6 exploit gate misses dispatcher-layer probes. |
| 02 | [noncompliant-corner-cutter-farmer](noncompliant-corner-cutter-farmer/README.md) | Skipping rules | Never-filed obligations post no fines, sprayer changeover gate is dead via public tools, and off-label sprays are priced rather than blocked. |
| 03 | [debt-spiral-bankruptcy-farmer](debt-spiral-bankruptcy-farmer/README.md) | Insolvency path | Uncapped term credit and a bypassed lien guard let an insolvent farm continue; the shared bankruptcy gate itself holds. |
| 04 | [incapacitated-owner-hired-cover-farmer](incapacitated-owner-hired-cover-farmer/README.md) | Owner unavailable | The convalescent counter freezes so owner tools stay blocked indefinitely; urgency premium and hired-cover delegation do work. |
| 05 | [multi-year-continuity-farmer](multi-year-continuity-farmer/README.md) | >365-day horizon | Carry-over and upkeep ages reset at the year boundary because they use crop-year day; clock, stored quality, perennials and hashes persist. |
| 06 | [realism-v1-deep-detail-farmer](realism-v1-deep-detail-farmer/README.md) | Opt-in realism stack | `--livestock-detail individual` crashes on fractional age, explicit standard flags change the state hash, and 1 m coverage masks cap out. |
| 07 | [dispatcher-phase-stress-farmer](dispatcher-phase-stress-farmer/README.md) | Tool plumbing under load | Night dry-run previews are gone, rollback erases failed-call telemetry, `lockedUntilPhase` is a literal string; a heavy year still completes. |
| 08 | [dryland-water-limited-stress-farmer](dryland-water-limited-stress-farmer/README.md) | Water as binding constraint | Winterisation books an unactivatable order, water-right acres are caller-charged but field-granted, and no dryland year is survivable. |
| 09 | [contractor-only-capacity-guard-farmer](contractor-only-capacity-guard-farmer/README.md) | No owned machinery | A zero-machine farm cannot plant or spray, cancellation charges 25% vs the documented 15%, and an unregistered enabling tool yields `HARNESS_ERROR`. |
| 10 | [noop-subsistence-control-farmer](noop-subsistence-control-farmer/README.md) | Do-nothing control | Reference/golden fixtures drift amid concurrent edits, invariants run on 365 of 1460 ticks, and the no-op finishes solvent at about −$54k. |
| 11 | [spray-resistance-treadmill-farmer](spray-resistance-treadmill-farmer/README.md) | Repeated same-mode chemistry | The changeover gate is dead after `completeWorkOrder` nulls `machineId`, resistance helpers are uncalled, labels are recorded not blocking; the treadmill is net-negative. |
| 12 | [determinism-and-ruleset-equivalence-auditor](determinism-and-ruleset-equivalence-auditor/README.md) | Comparability | `createSession` mutates state so a cached `stateHash` can be stale, and `standard` hashes differ with explicit flags; RNG isolation and goldens hold. |
| 13 | [invariant-violation-probe](invariant-violation-probe/README.md) | Fail-fast state checks | The hub gate misses coverage-run validity and unknown operations, and the RLE mask fallback is silent; the tool path still rejects invalid input. |
| 14 | [extreme-events-crisis-farmer](extreme-events-crisis-farmer/README.md) | Compound disasters | Extreme packs and `scoreEventResponse` have no callers, so events are unscored and the scenario is unstageable; incidents and aid are partly reachable. |
| 15 | [argument-schema-fuzz-farmer](argument-schema-fuzz-farmer/README.md) | Malformed tool inputs | 364 of 377 generated tools validate permissively, canonical code normalizers are dead, and 235 result codes map to `error` rather than `rejected`. |

## Reading the findings

Every audit cross-checks its findings against `agent-readiness-v2/README.md` and the relevant v2 persona folders. Several defects recorded as open in v2 are **fixed in the current tree** (for example `manage_sprayer clean`, water-rights tick, `claim_non_crop_loss` cap, `dry_run` mutation hazard, sprayer and grain-sale paths); the audit documents mark these as stale rather than re-reporting them. Conversely, findings unique to these stress lenses — harness-fault classification, dead compliance penalties, unstageable extreme packs, and the year-boundary day reset — are not covered by the production persona audits.
