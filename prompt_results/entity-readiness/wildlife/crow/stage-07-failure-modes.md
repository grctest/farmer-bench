# 7. Failure modes and recovery

| Failure | Code | Non-destructive | Specific | Recovery path |
|---|---|---|---|---|
| Out-of-season sighting | `NO_WILDLIFE_OBSERVATION` (all-zero, unseamed) / recorded zeros for `crow` | yes (no fee when all-zero; values recorded otherwise) | yes | values are 0 and the window is disclosed (`daysUntilWindow`); the `plant_field` hint is wrong (WLD-CROW-09) |
| Stale observation (age > 30 d) | not an error; `stale: true`, `pressure: null`, confidence 0 | yes | yes | re-scout with `scout_wildlife`; however status falls back to hidden pressure (WLD-CROW-02) |
| Control cap (4) | `RECORD_CAP_EXCEEDED` | yes | yes | unreachable in practice (WLD-CROW-06) |
| Insufficient cash (scout) | `INSUFFICIENT_FUNDS` + `enablingTool: borrow_operating_line`, `requiredCents`, `cashCents` | yes | yes | actionable |
| Insufficient cash (install) | `INSUFFICIENT_FUNDS` + `{fieldId, controlId}` only | yes | yes | no `enablingTool` / `requiredCents` (WLD-CROW-08) |
| Habituation | no error; `controlEfficacy` decays (0.7 → 0.64 over 120 d at 0.0005/day) | n/a | yes (status exposes `habituationPerDay`, efficacy) | re-install after expiry |
| Duplicate control | `DUPLICATE_CONTROL` (active-only) | yes | yes | wait for expiry or pick another product; expired controls are recycled |
| Install on never-scouted field | `BELOW_ECONOMIC_THRESHOLD` (pressure read = 0) | yes | yes | recover with `scout_wildlife`; the payload does not say so (WLD-CROW-08) |
| Unknown product | `UNKNOWN_PRODUCT` | yes | yes | catalogue is published in the observation |
| Unknown field | `UNKNOWN_FIELD` | yes | yes | — |

## Verdict

**Fully functional** for non-destructive, specific rejection; **partially** for recovery guidance (two payloads omit the enabling tool).

## Evidence matrix

| Claim | Source | Evidence class |
|---|---|---|
| Refusals return the original state (no partial mutation) | `wildlife.ts:760–797`, `registry/wildlife.ts:42–50,95–100,166` | source-verified |
| Duplicate checked before any ledger post | `wildlife.ts:766–771` | source-verified |
| Cash checked before any ledger post | `wildlife.ts:780–782` | source-verified |
| Payback checked before any ledger post | `wildlife.ts:782–797` | source-verified |
| Codes registered | `tool-codes.ts:207,220,293,542` | source-verified |
| `NO_WILDLIFE_OBSERVATION` enables `plant_field` | `registry/wildlife.ts:88` | source-verified |
