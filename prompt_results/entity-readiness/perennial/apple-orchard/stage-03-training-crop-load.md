# Stage: Training system and crop load

Verdict: **Partially functional**

Training system changes cost and yield, but crop load is penalty-only.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| four training systems and factors | `#TRAINING_SYSTEMS`/`#TRAINING_SYSTEM_FACTORS` (206-224) | Exposed | source-verified |
| cost factor moves establishment and resale | `#perennialBlockValueCents` (251-264) | Effective | source-verified |
| yield factor moves harvested quantity | `#harvestBlock` (888-899) | Effective | source-verified |
| `thinFruit` accepts finite 0-100, window, once/year, cash | `#thinFruit` (478-521) | Executed | source-verified |
| persisted load drives overload penalty | `#perennialBlockFactor` (1287-1290) | Effective | source-verified |
| thin tool schema requires fieldId and cropLoadPct | `registry/perennial-blocks.ts` (273-333); `REQUIRED_TOOL_ARGS` (379) | Exposed | source-verified |

Trace: `thin_perennial_fruit` reads `fieldId`/`field_id` and `cropLoadPct`; the engine rejects non-finite or out-of-[0,100] values with `VALIDATION_ERROR`, rejects outside 100-160 and a second call in the same year with `PRECONDITION_FAILED`, and charges `acres * 32,000c`. The rounded load is persisted and later read by `perennialBlockFactor`, so a caller cannot bypass the overload penalty by supplying a label: the penalty is computed from the persisted number. However the load has no positive yield response: `harvestBlock` quantity depends on age/prune/frost/disease/biennial/noise, not on load, so a load above target can only lower the factor and a load at or below target changes nothing. Since establishment seeds `cropLoadPct = targetCropLoadPct`, a rational agent never pays to thin; the annual thin alert then nags for a cost-only action (finding M-03).
