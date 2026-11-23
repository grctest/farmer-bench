# Step 5 — Complete the rename

Spec §3.5: update every call site, exported barrel, test import, and `lat.md` wiki link; keep `// @lat:` backlinks pointing to the same section. This document is the implementation checklist that must accompany every fix in [findings-and-fixes.md](findings-and-fixes.md). No item here has been applied.

## Per-finding call-site ledger

| Finding | Declaration(s) to change | All other sites that must move with it | Exported / API impact |
|---|---|---|---|
| F-01 | `engine/scoring.ts:280,287,294` (`n`/`p`/`k`) | `engine/scoring.ts:305` (uses all three) | None — locals only; not in `api-manifest.json` |
| F-02 | `engine/imagery.ts:55-59` (`ImageryValues` + 3 fields) | `imagery.ts:128-132` (truth), `:136-149` (noisy values), `:205-212` (`imageryAdvice` reads `order.values.nitrogen/moisture`); `engine/state/invariants-extra.ts:1285` (persisted key `'vigour'`) | `ImageryValues` is not listed in `api-manifest.json`; persisted JSON keys are a compatibility surface — see "Persistence" below |
| F-03 | `engine/active-domains.ts:41-46` (`enabled`, `present`), `:52` (local `has`) | `active-domains.ts:54-106` (object literals), `:112` (assertion); `engine/observe-alerts.ts:856-857`; `tests/unit/engine/crop-animal-expansion.test.ts:607` | Fields on an exported interface, but the interface name itself is not in `api-manifest.json`. **Scope conflict:** `agent-extra-readiness/.../probes/probe.ts:25` and `probe-midseason.ts:43,55` read `c.enabled`/`c.present` and are `agent-*` outputs that this audit may not edit — see "Scope conflict" below |
| F-04 | `validity/exploits.ts:331` (`result`), `:335` (`riskCarrying`), `:330` (comment) | `validity/exploits.ts:436,437,444,451,457,462,467,475,483,488,493,498,505,510,515,521` | Private function; no barrel/manifest change |
| F-05 | `engine/state/advanced-systems-state.ts:371` (`enabled`) | `engine/automation.ts:75`; `engine/state/invariants-advanced-systems.ts:188`; **keep** `tools/registry/operations.ts:304,315,356,364` tool arg/result as `enabled` and map at the boundary | `AutomationRuleState` is re-exported from `state/types.ts:309+`; type name unchanged, field shape change is persisted state — needs a compatibility decision |
| F-06 | `season/orchestration.ts:494` param `enabled` | `season/orchestration.ts:236` (only call site) | Private function; none |
| F-07 | `engine/calibrated-livestock.ts:149-150` (`b`, `c`) | `engine/calibrated-livestock.ts:153-155` (`peakDay`, `shapeAtPeak`, `shape`) | Local consts; none |
| F-08 | `tools/livestock/registry-livestock-parasites.ts:26` (`handleParasiteActions`) | `tools/livestock/registry-livestock-husbandry.ts:61` (import), `:81` (invoke); **`lat.md/tool-plumbing.md:11` wiki link** `[[src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions]]`; keep the `// @lat:` backlink at `registry-livestock-parasites.ts:21` on the renamed function | Not in `api-manifest.json` |
| F-09 | `engine/observe.ts:797` (`marketReport.enabled`); `engine/state/types.ts:303-304,410` (`enabled` on three optional seams) | `observe.ts:1174` (`enabled: true` literal); `engine/scheduler/index.ts:758,1050` (`pausedOrderCarryover?.enabled` reads); `engine/market-system.ts:574,590` read only seam presence (no field change needed) | `Observation` is agent-facing; changing a serialized observation key is a consumer-visible decision |

## `lat.md` backlink and wiki-link rules

- `// @lat:` comments must stay on the same section they annotate; only the symbol token in a wiki link changes when the symbol is renamed. F-08's backlink line `// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]` at `registry-livestock-parasites.ts:21` must remain immediately above the renamed function.
- Wiki links that name a changed symbol must be updated in the same change: `lat.md/tool-plumbing.md:11` (F-08). Links that name an unchanged anchor need no edit: `lat.md/state-model.md:35` (links `domainCapabilityMap`, whose name is unchanged), `lat.md/scheduler.md:49` (links `AutomationRuleState` and `assertAdvancedSystemsState`, both unchanged) — but `scheduler.md:49`'s prose "applies enabled rules" should be reworded if F-05 lands, e.g. "applies rules whose `isEnabled` is true".
- `lat.md/crops.md:73` links `imagery.ts#orderImagery`/`#imageryAdvice`/`#applyImageryPrescription` (all unchanged under F-02); no link names `ImageryValues`, so no wiki link must move for F-02.
- `lat check` must pass after the implementation; the current baseline result is recorded in [step-6-validation.md](step-6-validation.md).

## Barrels and API manifest

- `src/farmbench/api-manifest.json` currently pins 1000 exports; `bun run api:check` regenerates and compares it. None of F-01…F-11 renames a named export, so the manifest is expected to stay byte-identical. If an implementer chooses to rename `handleParasiteActions` as a public re-export (it is not one today), regenerate the manifest with `bun run api:manifest` in the same commit.
- Public barrels (`src/farmbench/index.ts`, `src/farmbench/public/*.ts`, `src/farmbench/ops-surface.ts`) do not re-export the changed symbols, so no barrel edit is required. Verify with `bun run api:check` rather than by inspection alone.
- `lat.md/public-api.md`, `lat.md/api-barrels.md`, `lat.md/tool-domains.md`, and `lat.md/tool-catalog.md` describe the public surface; none name the proposed symbols (verified by search).

## Persistence and agent-facing strings

- F-02 touches persisted imagery keys (`invariants-extra.ts:1285` enumerates `'vigour'`, and `ImageryOrder.values` is written into `extendedSystems.imagery` at `imagery.ts:188-191`). Prefer renaming only the TypeScript property while keeping JSON keys via an explicit mapping; if JSON keys change, a persisted-state migration and a comparability review are required.
- F-05 changes a field of `AutomationRuleState`, which is persisted in `automation.rules`. Same rule: keep serialized keys unless a migration is intended.
- F-09 changes fields of `Observation`, which is handed to providers. Rename only if the provider-visible contract is deliberately versioned; otherwise document as a presence-only marker (see step 3).
- The `set_automation` tool argument `enabled` (`tools/registry/operations.ts:304`) and `data.enabled` result field (`:315`) are agent-facing and are explicitly out of scope for the rename; map them to the new internal name at the tool boundary.

## Scope conflict that must be resolved before implementing F-03

The guardrail forbids editing `agent-*` outputs, but two probe files read the fields proposed for rename:

- `agent-extra-readiness/interaction/domain-activation-tick-set-farmer/probes/probe.ts:25` — `({ domain: c.domain, enabled: c.enabled, present: c.present, equal: c.enabled === c.present })`
- `agent-extra-readiness/interaction/domain-activation-tick-set-farmer/probes/probe-midseason.ts:43,55` — `c.enabled === c.present`

A "complete" rename cannot silently break those probes. The behavior-preserving option is to keep deprecated readonly aliases `enabled`/`present` on `DomainCapability` alongside `isActive`/`hasStateEvidence` for the probes, then remove the aliases only with explicit operator authorization to touch the `agent-*` outputs. This is why F-03 is documented but not applied.

## Fixed-seed discipline

The spec requires working from a fixed seed (e.g. `--seed 1`) and no live provider. The baseline probes in [step-6-validation.md](step-6-validation.md) used only local deterministic commands (`reference:check`, `golden`, `types`, `lint`, etc.). After implementation, re-run the same commands plus `bun run farmbench smoke --seed 1` and `bun run farmbench run --driver scripted_farm_year --seed 1`; the reference baseline and golden hashes must be unchanged because these are behavior-preserving renames.
