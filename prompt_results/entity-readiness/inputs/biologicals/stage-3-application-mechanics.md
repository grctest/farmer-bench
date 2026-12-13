# Stage 3: Application mechanics

Entities `mycorrhizal_inoculant` / `seed_treatment`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | One `apply_soil_amendment` entry, order 24.95, phase `M/A/E` (`src/farmbench/tools/registry/soil-amendments.ts:43-81`). | source-verified |
| Reachable | Known amendment id, catalog row, field exists, record cap not hit, cash covers the charge (`src/farmbench/engine/soil-amendments.ts:232-300`). | source-verified |
| Executed (paid path) | `applySoilAmendment` appends the record and posts the ledger entry synchronously (`:308-375`). | source-verified |
| Executed (seed path) | A treated seed lot triggers `recordPrepaidAmendment` at planting completion with no ledger entry (`src/farmbench/engine/crop-completion.ts:1239-1253`; `src/farmbench/engine/soil-amendments.ts:439-475`). | source-verified |
| Effect: uptake | Active records multiply the crop quality chain: mycorrhiza ×1.12, seed treatment ×1.05 (`src/farmbench/engine/agronomy.ts:1795`; `src/farmbench/engine/soil-amendments.ts:478-491`). | source-verified |
| Duration | 120 and 60 days via authored `durationDays` plus ordinal-based activity (`src/farmbench/engine/soil-amendments.ts:179-209`). | source-verified |
| Persisted | `field.amendments` records. | source-verified |

## Trace

- Public tool: `apply_soil_amendment` (`src/farmbench/tools/registry/soil-amendments.ts:46`).
- Handler: entry `invoke` → `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221`); planting → `recordPrepaidAmendment` (`:439`).
- Engine mutation: `field.amendments` append; ledger posting on the paid path only (`:318-353`).
- Scheduler/Night caller: agronomy per-tick pass (`src/farmbench/engine/agronomy.ts:1795`).
- Persisted state/invariants: cap and `untilDay` bounds (`src/farmbench/engine/state/invariants-extra.ts:497-511`).
- Observation/alert: `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts:92-114`); `amendmentAlerts` (`src/farmbench/engine/soil-amendments.ts:387-430`).

## Findings

- **BIO-1 (High):** the out-of-window refusal returns an unregistered code. At flowering/grain_fill/mature, `applySoilAmendment` returns `OUT_OF_WINDOW` (`src/farmbench/engine/soil-amendments.ts:102-111, 235-237`), which is absent from `src/farmbench/tools/tool-codes.ts`, so the dispatcher returns `HARNESS_ERROR` and records it in `session.harnessErrors` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **BIO-2 (High):** the prepaid planting path bypasses the record cap. `recordPrepaidAmendment` appends without the `MAX_AMENDMENTS_PER_FIELD` check (`src/farmbench/engine/soil-amendments.ts:439-475`), while the invariant rejects more than six records (`src/farmbench/engine/state/invariants-extra.ts:497-500`). Planting a treated seed lot on a field that already holds six amendment records writes the seventh and fails validation.
- **BIO-7 (Low):** partial inventory is ignored on the paid path; `consumeAmendmentInventory` returns `null` unless the full field acreage is covered (`:113-155`), so the handler charges full cash and leaves the lots untouched (`:279-300`).

## Stage verdict

**Partial.** Uptake genuinely reaches persisted crop state, but the window code is misclassified, the prepaid path can violate the record invariant, and partial inventory is stranded.
