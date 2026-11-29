# Findings and fixes — Root storage cellar (re-audit)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Ranked findings (4) — active counts: Critical 0 · High 0 · Medium 3 · Low 1

#### RC-01 — `build_root_storage` is exposed in the `operations` domain, not `storage` [Medium]

Evidence class: source-verified. `tools/registry/operations.ts:494-496` defines `build_root_storage` with `domain: 'operations'` and registers via `operationsToolEntries`; `storageToolEntries` (`tools/registry/storage.ts:1514`) exposes `store_root_crop` and `configure_root_store` (`:2272`) but no build action. `nextRootStructureId` produces `ROOT-STORAGE-n`..

**Fix:** Document the build tool as `operations#build_root_storage` (or re-export into storage with one canonical registration); keep the duplicate-ID guard.

**Positive regression:** One provider-visible build tool creates `ROOT-STORAGE-1` once with a single cash/hours debit.

**Negative regression:** No duplicate store can be minted by switching domains.

#### RC-03 — Cure/hold timers are lot-level day arithmetic, not a timed structure action [Medium]

Evidence class: source-verified. `configure_root_store` (`tools/registry/storage.ts:2272`) validates temperature/RH against the grain-handling root profile and sets lot `storageQuality`; `potatoCureOutcome` (`engine/crop-quality.ts:123`) and `rootHoldingWindowStatus` (`:353`) price storability 0.45–0.95 and root holding loss. No separate timed cure phase advances on the structure itself..

**Fix:** Publish cure/hold progress as an observable structure-level timer with its enabling tool, or document that cure is lot-day arithmetic in `engine/crop-quality.ts`.

**Positive regression:** A potato lot cured 12 days at 13–16 °C earns the published storability band and grade.

**Negative regression:** An interrupted/out-of-band cure lowers storability and raises Night cwt loss.

#### RC-04 — Failed-structure spoilage step does not cover root stores [Medium]

Evidence class: source-verified. `engine/infrastructure-assets.ts#failedStorageSpoilageFactor:948-969` applies `FAILED_BIN_SPOILAGE_STEP = 0.25` only when asset `kind` is `grain_bin`, `silo` or `flower_cooler` (added since the prior audit). A failed root cellar has no path through this helper; its lots decay only via `crop-quality.ts#advanceStoredCropQuality:1005`..

**Fix:** Extend `failedStorageSpoilageFactor` to recognise the root-store kind and apply the step to root lots at Night (mirror `market-system.ts:388`).

**Positive regression:** A failed cellar raises spoilage on every stored root lot, not just grain bins.

**Negative regression:** A sound cellar keeps the baseline decay rate.

#### GB-01 — `repairStructureToolEntries` is a filter alias, not a separate registration [Low]

Evidence class: source-verified. `tools/registry/machinery-repair.ts:572` is `repairToolEntries.filter(name === 'repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1547`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`)..

**Fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.

**Positive regression:** One provider-visible repair tool restores a failed bin/silo.

**Negative regression:** No agent expects the slice to be a second registration or double-charges a repair.


## Now-fixed items (claim re-verified as resolved)

The stale 'absent root helpers' claim is resolved: `rootQuantityCwt` (`engine/storage-logistics.ts:79`), `rootOccupancyCwt` (`:190`) and `storageOverflowBu` (`:546`) have live callers in `tools/registry/storage.ts:171,354` and `engine/observe-views-slices.ts:94-99`. source-verified.

## Withdrawn / downgraded historical claims

- Stale 'absent root helper' claim is withdrawn.

Every open finding above was re-derived from current source at re-audit time; no finding was carried over on prior-report authority alone.
