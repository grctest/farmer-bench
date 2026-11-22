# Stage 6 — Response

A warning is only useful if an action can change state before damage lands. A real mitigation action does exist — `manage_livestock action=shelter` mutates `herd.shelterKind` and feeds `mitigateThermalLoad` — but there is no warning that triggers it, so the response is robotic standing setup rather than an early-warning reaction. Ration and housing mitigation math is out of scope here except as the receiving end of a delivered warning.

## What works

- `manage_livestock` is registered at `src/farmbench/tools/livestock/livestock.ts:12` and delegates followups to `manageLivestockFollowups` at `registry-livestock.ts:167-168`.
- `action=shelter` is handled by `shelterFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:783-850`, mapped at `:1061`): it validates `shelterKind ∈ {open, windbreak, shelter, barn}`, charges a one-time tiered fee ($0/$80/$220/$600), posts a `repairs`/`cash` ledger entry, and writes `herd.shelterKind` into state (`:824-848`). This is genuine state mutation, not a notice-only result. [[lat.md/tool-plumbing#Livestock action tables]]
- The mutation is consequential: `mitigateThermalLoad` (`src/farmbench/engine/livestock-ration.ts:743-771`) splits the load into a heat leg (`tMaxC >= 32`) and a cold leg, then scales both by `shelterThermalRelief(shelterKind)` factors; `thermalReserveForHerd` (`livestock-tick.ts:156-168`) applies the reduced mortality/penalty. `shearReliefActive` (`livestock-husbandry.ts:1167`) is an analogous standing heat-relief state.
- The action is schema-reachable from native tool callers: `shelterKind` is in the broad `ALL_TOOL_ARG_KEYS` inventory (`input-schema-fallbacks.json`), so `validateToolArgs` accepts it even though the per-tool fallback list for `manage_livestock` is smaller. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No trigger.** Nothing calls `stressIsDangerous`, no thermal alert reaches `buildObservation` (`observe.ts:936-966`), and no notice fires on a threshold crossing. The agent has no reason to call `action=shelter` "before damage occurs" other than independently reading a forecast and guessing.
- **The only thermal notice is post-relief.** `THERMAL_SHELTERED` (`livestock-tick.ts:169-177`) fires only when `relief.relieved` is already true — i.e. after the standing shelter has done its work — so it confirms rather than warns.
- **Shelter is standing state, not a per-event order.** `shelterFollowup` sets a persistent `shelterKind`; there is no work-order path that books a temporary windbreak before a cold snap, so even a perfect warning maps to a coarse, one-way setting.
- **Warning-driven ration/herd actions are out of scope but also absent.** Per guardrail we do not audit mitigation math, but note that no tool accepts an index or danger flag as an argument; the only bridge from a warning to state is the generic shelter action above.

## How to fix

- Emit a pre-loss thermal alert (stage 4 fix) whose `enablingTool` is exactly `manage_livestock` with `action=shelter` and a recommended `shelterKind`, so the agent has an explicit, reachable response.
- Add a bounded per-herd "shelter until day" seam or a dedicated work order if warnings should trigger temporary protection rather than permanent standing state; validate it through the existing shelter invariant.
- Include the post-action relief effect in the observation (e.g. `heatDanger` before/after, expected mortality reduction) so the agent can verify its response worked.

## Evidence

Source-verified: `livestock.ts:12`; `registry-livestock.ts:167-168`; `registry-livestock-followups.ts:783-850,1061`; `livestock-ration.ts:743-771`; `livestock-tick.ts:156-168,169-177`; `livestock-husbandry.ts:1167`; `input-schema-fallbacks.json` key scan. Runtime probe unavailable (environment EIO), see folder README.

[[lat.md/scheduler#Work orders]] [[lat.md/livestock-systems#Housing and grazing]]
