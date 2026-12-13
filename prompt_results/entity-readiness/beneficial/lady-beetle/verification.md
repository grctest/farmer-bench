# Verification - lady beetle release

## Method

Source-only audit of the current tree. Docs read: root `README.md`, `CHANGELOG.md`, `lat.md/precision-agronomy.md` (Pest pressure, Beneficial insects), `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/invariants.md`, `lat.md/crops.md` (beneficial references), plus the current implementation map files as needed. Code read: `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `pests.ts`, `crop-operations.ts`, `observe.ts`, `observe-alerts.ts`, `state/invariants-extra.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/registry/field-work.ts`, `tools/input-schema-fallbacks.ts`, `catalog/provisional.ts`, `catalog/data/products/bee_supply.json`, `catalog/data/crops/soybean.json`, `core/ids.ts`, `engine/tick.ts`.

No code was executed against the farm. No dispatcher probe, no `bun test`, no full check chain, no model provider. Runtime behavior is **not re-probed**.

## Probe configuration (reserved, not executed)

- Seed: `farmbench`
- Ruleset: `realism_v1`
- Opening scenario: standard campaign start
- Horizon: 365 days (one full year)

No evidence in this audit is classified `runtime-probed`; a future probe with this configuration would be needed to upgrade any claim.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Re-derived from current code and docs | All findings and stage verdicts |
| committed-artifact | Dated artifact from an earlier run | Not used to establish current status |
| runtime-probed | Live execution | None (not authorised) |
| historical | Earlier report claim | Only used as a starting point, then re-derived |

## Environment notes

- The prompt's deliverable path text says `prompt_results/entity-readiness/beneficials/lady-beetle/`; the batch target (and existing on-disk folder) is `prompt_results/entity-readiness/beneficial/lady-beetle/`. The batch target was used, per the run instruction.
- No I/O errors were encountered on the paths read.

## Commands used

- File reads and `grep` over the paths above; `lat_locate`/`lat_section` fallbacks via direct reads when semantic search was unavailable.
- No test, build or run command.

## Re-verification checklist for a future pass

1. `LB-01`: confirm whether `fieldPestSuppression` still receives a single settled profile id.
2. `LB-02`: confirm the lot-consumption path still posts the full per-acre charge.
3. `LB-03`: check `lat.md/precision-agronomy.md` line 65.
4. `LB-04`: check `untilDay` arithmetic and clamp.
5. `LB-05`: check for a beneficial expiry alert.
