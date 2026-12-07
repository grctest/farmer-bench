# Stage 5 — Coordination

Do `notifyPollinators` and notices change the outcome, or are they notice-only no-ops?

Verdict: **Functional, but field-wide.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `manage_sprayer action=notify`. |
| Registration/availability | Reachable | `src/farmbench/tools/registry/sprayer-hygiene.ts:117-148`. |
| Handler | Live | `notifyPollinators` (`src/farmbench/engine/sprayer-hygiene.ts:775-805`). |
| Engine mutation | Live | Appends a `PollinatorNoticeRecord` to hygiene state (`:789-803`). |
| Scheduler/Night caller | Live | `pollinatorNoticeActive` consumed nightly (`src/farmbench/engine/bees.ts:1112-1114`, `:1606-1608`). |
| Persisted state/invariants | Live | Notices capped at `MAX_POLLINATOR_NOTICES` (`sprayer-hygiene.ts:786-788`). |
| Observation/alert | Live | Spray-hazard label names the enabling tools (`work-order-label-checks.ts:215-240`). |
| Ledger/NAV | Indirect | Avoided standing hit and fee dock. |

## Per-stage trace

Coordination changes the outcome in three concrete places:

1. **Drift damage is suppressed:** the drift health-loss draw runs only when `!coordinated` (`src/farmbench/engine/bees.ts:1131-1135`).
2. **Fallout is avoided:** `beekeeperFallout` returns zero standing hit and fee dock when `coordinated` (`src/farmbench/engine/apiary-quality.ts:1009-1026`), called at `bees.ts:1151-1159` and `:1622-1626`.
3. **Spray efficacy penalty is avoided:** `bloomWithoutNotice` applies a 0.9 efficacy factor when spraying bloom without a notice (`src/farmbench/engine/crop-operations.ts:1011-1021`).

`pollinatorNoticeActive` is valid for `POLLINATOR_NOTICE_VALID_DAYS` within the same year (`src/farmbench/engine/sprayer-hygiene.ts:867-883`).

## Gaps

- The notice is keyed to `fieldId` only, so one notice protects every hive/colony associated with the field, not just the apiary named in the notice (`:874-880`). See [F36-04](findings-and-fixes.md).
- `notifyPollinators` validates the field but not that `apiaryId` exists (`:783-796`). See [F36-03](findings-and-fixes.md).
