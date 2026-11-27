# Step 5 — Complete the rename

Renames must be complete: every call site, export barrel, test import, `lat.md` wiki link, and `// @lat:` backlink. This document records the exact sweep required for each open finding; it is a checklist for a later implementation, not a description of work done.

| Finding | Source declaration | Call sites / readers to update | Barrel / export | `lat.md` + `@lat:` | Persisted / API keys |
|---|---|---|---|---|---|
| N-01 `ImageryValues` fields | `engine/imagery.ts:54-58` | truth `:165-169`, noisy `:173-184`, advice `:245,247`; any registry reads of `order.values.*` | `ImageryValues` type is exported; check `public/` barrels | `lat.md/crops#Precision imagery…` names functions, not fields | Keep persisted key `vigour` etc. via explicit mapping; provider-facing `Observation` needs version decision |
| N-02 `DomainCapability` flags | `engine/active-domains.ts:40-46` | seven literals `:54-106`, invariant `:112`, `observe-alerts.ts:856-857`, `tests/unit/engine/crop-animal-expansion.test.ts:644` | `domainCapabilityMap` name unchanged | `lat.md/state-model#Active domains` links `domainCapabilityMap` (unchanged) | **Blocked** by `agent-extra-readiness/.../probes/probe.ts:25` and `probe-midseason.ts:43,55`; keep aliases |
| N-03 `AutomationRuleState.enabled` | `engine/state/advanced-systems-state.ts:371` | `automation.ts:143`, `invariants-advanced-systems.ts:188`, writer `tools/registry/operations.ts:359` | type re-exported via state barrels | `lat.md/scheduler#Standing night automations` prose needs rewording; wiki links intact | Keep agent arg `input['enabled']` (`operations.ts:307`) and persisted `enabled` key |
| N-04 `preflightModels` param | `season/orchestration.ts:494` | single call `orchestration.ts:236` | private | none | none |
| N-05 Wood `b`/`c` | `engine/calibrated-livestock.ts:149-150` | `:153-155` | private locals | `lat.md/livestock#Dairy and processing` links the exported function (unchanged) | none |
| N-06 `handleParasiteActions` | `tools/livestock/registry-livestock-parasites.ts:26` | `registry-livestock-husbandry.ts:63,83` | exported from tool module; check tool barrels | **Update** wiki link `lat.md/tool-plumbing.md:11`; keep `@lat:` backlink at file head above the function | none |
| N-07 dispatcher `envelope` | `runner/dispatcher.ts:584` | `:638,709,896,1182,1283,1342,1525`; `result` locals `:197,706,896,1525` | private | none | none |
| N-08 regression locals | `engine/livestock-depth.ts:45,50,51`, `livestock-reserves.ts:741` | same-function uses only | private | none | none |
| N-09 seam flags | `observe.ts:895`, `state/types.ts:303,304,410` | `observe.ts:1308-1312`, `scheduler/index.ts:905,1298` | `Observation` is provider-facing | none | version decision required |
| N-10/N-11/N-12/N-13 locals | see [step-1](step-1-flag-vague-names.md), [step-3](step-3-name-booleans-as-predicates.md) | same-function / same-file | private | none | none |

## Public API rule

The prompt forbids changing a public API export name without updating `src/farmbench/api-manifest.json` and `lat.md/` references together. Of the open findings, only `ImageryValues` (N-01) and `AutomationRuleState` / `DomainCapability` (N-02/N-03) touch exported types; the functions in N-06/N-07 are exported from their modules but the dispatcher guard names (`isSuccessfulEnvelope`/`isFailedEnvelope`) are the manifest-sensitive ones and are **not** proposed for rename. Baseline manifest hash for comparison: `6567df8841fd82cbb4f6be756e62c7371095123f2ebecff4e76df66c9a26dc87` (see [validation-evidence.md](validation-evidence.md)).

## `@lat:` backlink rule

Keep each `// @lat:` comment attached to the same section when its host symbol is renamed. The concrete case is `registry-livestock-parasites.ts`: the backlink `[[tool-plumbing#Tool plumbing#Livestock tools]]` sits above `handleParasiteActions` and must move with (or stay immediately above) the renamed `tryApplyParasiteAction`.
