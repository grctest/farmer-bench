# Stage 2 — Transplants — high-input flower farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `raise_transplants`, `plant_transplants` | `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | single registrations | source-verified |
| Reachable | flower plug profiles | `engine/transplants.ts#TRANSPLANT_CROPS` | both flower ids present with days-to-ready/cost/bonus — **now fixed (HI-04)** | source-verified |
| Executed | batch consumption | `engine/transplants.ts#useTransplantBatch`, `engine/crop-completion.ts#applyCropWorkOrderCompletion` | one-time batch use; work-order activation | source-verified |
| Effective | establishment bonus | `engine/transplants.ts#transplantAlerts` | bonus folds into stand establishment | source-verified |

## Trace

- **Exposed / reachable:** a premium plug batch can establish a flower stand.
- **Executed / effective:** batch dating/expiry, cell/capacity limits and one-time consumption are live; no helper silently plants.
- **Settled / repeatable:** source-verified; no runtime replay.

## Gaps / now-fixed

- **Now-fixed HI-04:** do not report flowers as absent from `TRANSPLANT_CROPS`.
- No runtime probe; cap on cell capacity is generic, not flower-specific.

## Verdict rationale

The premium transplant route is present and complete in source; "functional" is qualified as source-only.
