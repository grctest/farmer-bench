# Stage 5 — Bloom pollination — high-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `assess_hive_siting`, `manage_livestock` (apiary) | `engine/bees.ts`, `engine/apiary-gates.ts#contractBloomSpray` | generic apiary tools live | source-verified |
| Effective | pollination factor | `engine/bees.ts#requiredHivesPerAcre`, `#pollinationFactor`, `POLLINATION_EFFECT_SENSITIVITY` | flower ids present with generic weights (`:529-530`) | source-verified |
| Effective | bloom overlap | `engine/bees.ts#apiaryBloomActive`, `#bloomSprayHiveRisk` | no flower/`flowering`-specific branch | source-verified |
| Settled | bloom spray gate | `engine/apiary-gates.ts#contractBloomSpray` | generic crop gate; no flower contract | source-verified |

## Trace

- **Exposed / reachable:** hives can be rented/placed on flowering fields.
- **Executed / effective:** `pollinationFactor` reaches yield through generic sensitivity; no flower-specific grade/contract effect (HI-05).
- **Observable:** no flower-pollination readout.
- **Repeatable:** generic apiary path; no runtime replay.

## Gaps

- HI-05 (Medium): add a flower pollination seam keyed on `FLOWER_CROP_IDS` and `stage === 'flowering'`.

## Verdict rationale

Generic pollination exists and has flower ids in its weight table, but the premium "flower pollination contract" is not implemented.
