# Stage 6 — Frugal holding — minimum-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `get_storage_status`, `hold_flowers` | `tools/registry/storage.ts#holdFlowers` | ornamental bunch lots accepted; catalog handling defaults | source-verified |
| Effective | shelf life | `engine/flower-quality.ts#advanceFlowerQuality` | default 12°C/70% RH when no profile; vase-life/damage downgrades | source-verified |
| Effective | one-time spoilage | `engine/flower-quality.ts#advanceFlowerQuality`, `crop-quality.ts#harvestQualityOverlay` | decay is monotonic per Night, keyed on persisted snapshot | source-verified |
| Reachable | hidden cooler prerequisite | `tools/registry/storage.ts` | none — no cooler gate blocks sale | source-verified |

## Trace

- **Exposed / reachable:** holding is optional; no hidden cooler prerequisite blocks the sale.
- **Executed / effective:** an unheld lot decays from default conditions; this is implicit, not a selectable `no_cooler` mode (MI-05).
- **Settled / durable:** vase-life starting point persists.
- **Repeatable:** Night decay repeats; no runtime replay.

## Gaps

- MI-05 (Medium): add `holdingMode`/`no_cooler` and expose it via `holdFlowers`.

## Verdict rationale

A no-cooler path effectively exists as default decay, but it is not a first-class, observable mode.
