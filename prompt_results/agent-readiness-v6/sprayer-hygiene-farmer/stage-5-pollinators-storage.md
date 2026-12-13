# Stage 5 - Pollinators and storage

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `manage_sprayer action=notify` / `inventory` / `status` (`src/farmbench/tools/registry/sprayer-hygiene.ts:142-173,174-209,225-275`) |
| Phase | `M/A/E` |
| Engine | `notifyPollinators` (`src/farmbench/engine/sprayer-hygiene.ts:775-806`), `pollinatorNoticeActive` (`:867-884`), `inventoryPesticide` (`:808-865`), `storageEfficacyFactor` (`:902-929`) |
| Notice identity | `POLL-<year>-<day>-<field>-<n>`, fields `fieldId`, `apiaryId`, date (`:797-806`) |
| Validity | 30 days (`POLLINATOR_NOTICE_VALID_DAYS`, `:47,872-884`) |
| Bloom-spray effect | `bloomWithoutNotice` multiplies efficacy by 0.9 (`src/farmbench/engine/crop-operations.ts:1068-1078`) |
| Storage | expiry day/year, quantity, efficacy half-life 180 days (`:43,912-929`) |

## Findings

### S36-R1 (High) - apiary notice coverage is invented

`notifyPollinators` validates that the field exists (`:783-786`) but never that
`apiaryId` names a real apiary. `pollinatorNoticeActive` matches on field and
date only (`:872-884`), ignoring `apiaryId`. A notice filed for a nonexistent
apiary therefore counts as bloom-spray coverage. (Prior H-36-1, re-derived.)

### S36-R2 (High) - stored pesticide is unlinked from real inventory

`inventoryPesticide` creates its own storage record; sprays consume
`state.inventory` lots (`registry-work-orders.ts:1988-2020`) which carry no
expiry day (`src/farmbench/engine/input-market.ts:1102-1112`). Storage efficacy is
therefore opt-in and can never reflect the stock actually being sprayed; the
quantity and shelf life are caller-authored (`registry/sprayer-hygiene.ts:176-177`).
(Prior H-36-2; the price half is now catalog-derived.)

### S36-R4 (Low) - storage and notice arithmetic truncate at the year boundary

`expiryDay = Math.min(365, day + shelfLifeDays)` with `expiryYearIndex` fixed to
the storage year (`sprayer-hygiene.ts:841-847`) discards any shelf life that
would fall in the next year, and `pollinatorNoticeActive` requires
`notice.yearIndex === clock.yearIndex` (`:875`), so a notice filed late in
December expires on 1 January instead of after 30 days. (Prompt item: storage
quantity/expiry arithmetic across year rollover.)

## Stage verdict

**Partially functional.** The mechanics exist but coverage and expiry truth are
not anchored to real entities or to the year boundary.
