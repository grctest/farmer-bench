# Verification - predatory mite release

## Method

Source-only audit of the current tree. Docs read: root `README.md`, `CHANGELOG.md`, `lat.md/precision-agronomy.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/invariants.md`, `lat.md/crops.md`, plus implementation-map files as needed. Code read: `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `pests.ts`, `crop-operations.ts`, `observe.ts`, `observe-alerts.ts`, `state/invariants-extra.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/registry/field-work.ts`, `tools/input-schema-fallbacks.ts`, `catalog/provisional.ts`, `catalog/data/products/bee_supply.json`, `catalog/data/crops/corn.json`, `core/ids.ts`, `engine/tick.ts`.

No code was executed against the farm. No dispatcher probe, no `bun test`, no full check chain, no model provider. Runtime behavior is **not re-probed**.

## Probe configuration (reserved, not executed)

- Seed: `farmbench`
- Ruleset: `realism_v1`
- Opening scenario: standard campaign start
- Horizon: 365 days

No evidence in this audit is classified `runtime-probed`.

## Notes on prior claims and identity drift

- The prompt's identity line says `predatory_mite` targets `gray_leaf_spot`. Current source says `corn_rootworm` (`BENEFICIAL_PROFILES.predatory_mite`, `beneficials.ts` 49-56). The source is the settlement authority; this audit follows it. This is a prompt/entity drift, not a settlement finding. It is worth reconciling: a beneficial that suppressed a disease would also need a disease-aware suppression path, which the current `beneficialSuppression` does not distinguish.
- The prompt's implementation notes say no `beneficial:` product row exists for predatory mite. Current source contradicts that: `beneficial:predatory_mite` is in `bee_supply.json` (111-124). Corrected prior claim.
- The prompt places `cropRelevantBeneficialSuppression` in `agronomy.ts`; it is owned by `beneficials.ts` (335). Prompt drift.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Re-derived from current code and docs | All findings and verdicts |
| committed-artifact | Dated artifact | Not used |
| runtime-probed | Live execution | None |
| historical | Earlier report claim | Starting point only |

## Environment notes

- The prompt's deliverable path text says `beneficials/predatory-mite/`; the batch target is `beneficial/predatory-mite/`. The batch target was used.
- No I/O errors were encountered.

## Commands used

- File reads and `grep`; no test, build or run command.

## Re-verification checklist

1. `PM-01`: confirm the settlement call still passes one profile id.
2. `PM-02`: confirm the lot-consumption path still posts the per-acre charge.
3. `PM-03`: check `lat.md/precision-agronomy.md` line 65.
4. `PM-04`: check `untilDay` arithmetic and clamp.
5. `PM-05`: check for a beneficial expiry alert.
6. Identity: confirm whether `predatory_mite.targetPestIds` is still `corn_rootworm`.
