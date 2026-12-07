# Stage 1 — Identity, registration and discovery

The asset kind is `pump`; it must be a bounded, registered, uniquely identified asset with a 110-day inspection clock, and no caller may forge a longer due day.

## Verdict

**Fully functional for identity/registration.** `pump` is in the closed kind list, the public tool always derives the due day from `infrastructureDueDay`, and the invariant validator bounds the inventory. The registration *price* is a flat provisional 100,000c shared by every non-bin kind, not a pump-specific calibrated basis.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `pump` is a member of `INFRASTRUCTURE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts:161-175` | source-verified |
| `infrastructureDueDay('pump')` returns 110 | `src/farmbench/engine/infrastructure-service.ts:47-76` (case at 69-70) | source-verified |
| `addInfrastructureAsset` uses `input.dueDay ?? infrastructureDueDay(kind)`, stamps `registeredYearIndex`, rejects duplicate ids, validates condition/repair cost | `src/farmbench/engine/infrastructure-assets.ts:708-748` | source-verified |
| Public `register_infrastructure_asset` accepts every kind and **always** passes `dueDay: infrastructureDueDay(assetKind)` (caller `dueDay` echoed in `ignoredArgs`) | `src/farmbench/tools/registry/infrastructure.ts:117-205` (due day at 175, ignored args 187-191) | source-verified |
| Registration cost for `pump` is the flat 100,000c provisional estimate | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| `assertInfrastructureState` bounds assets to ≤100, unique non-blank ids, known kind, condition 0–100, due day 1–365, non-negative integer repair cost, complete failure dates | `src/farmbench/engine/infrastructure-assets.ts:2949-3016` | source-verified |
| Invariant validator is called from the central invariant sweep | `src/farmbench/engine/state/invariants.ts:30,200` | source-verified |
| `get_infrastructure_status` publishes condition, due day, overdue days, service factor, and `waterServiceAvailable` for pump/well | `src/farmbench/tools/registry/infrastructure.ts:364-416` (392-397) | source-verified |
| The opening scenario registers no pump (only `grain_bin` and `silo`) | `src/farmbench/engine/scenario.ts:195-201,813-825` | source-verified |

## Trace

- **Public tool/schema:** `register_infrastructure_asset`, domain `operations`, phase `M/A/E`; handler keys `kind`, `assetId`/`asset_id`, `fieldId` (fallback schema keys plus `COMMON_TOOL_ARG_KEYS`).
- **Registration/availability:** single entry at order 59.91 (`infrastructureToolEntries`); no opening-state predicate beyond cash.
- **Handler:** validates `kind` against the closed list, checks cash, posts a `structures` debit / `cash` credit, then calls `addInfrastructureAsset`.
- **Engine mutation:** appends the asset and calls `applyInfrastructureServiceDerates`.
- **Scheduler/Night caller:** registration is synchronous; night/overdue reads use `infrastructureOverdueDays`.
- **Persisted state/invariants:** `extendedSystems.infrastructure.assets[]`; validated by `assertInfrastructureState`.
- **Observation/alert:** `get_infrastructure_status`; due/failure notices at Night.
- **Ledger/NAV settlement:** cash −100,000c, `structures` +100,000c; NAV carries the asset through `infrastructureAssetNavValueCents`.
- **Exact symbols:** `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureDueDay`, `addInfrastructureAsset`, `assertInfrastructureState`, `register_infrastructure_asset`.
- **Evidence class:** source-verified.

## Notes

- Uniqueness is enforced both at `addInfrastructureAsset` (duplicate id throws) and in `assertInfrastructureState`; the tool catches the throw and returns `VALIDATION_ERROR`.
- The default id `${kind}-${day}` can collide with an earlier same-day registration, producing an error rather than a second asset; this is a usability wart, not a forgery path.
- A caller cannot forge a longer due day through the public tool. `addInfrastructureAsset` itself honours an explicit `dueDay`, but it is an engine entry point, not provider-visible.
