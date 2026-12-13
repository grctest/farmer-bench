# Findings and fixes: `mycorrhizal_inoculant` / `seed_treatment`

Counts: **Critical 0 · High 2 · Medium 2 · Low 5**.
All findings are source-verified. Runtime behaviour is **not re-probed** (no probe authorized).

| ID | Severity | Title |
|---|---|---|
| BIO-1 | High | `OUT_OF_WINDOW` rejection is an unregistered code → HARNESS_ERROR |
| BIO-2 | High | Prepaid planting path bypasses the amendment record cap |
| BIO-3 | Medium | Expired amendment records never pruned; record cap becomes permanent |
| BIO-4 | Medium | Economics not evidenced |
| BIO-5 | Low | Duplicate price authority (profile vs catalog) |
| BIO-6 | Low | `MISSING_INVENTORY` is an unregistered code (latent) |
| BIO-7 | Low | Partial inventory ignored in favour of a full cash charge |
| BIO-8 | Low | No acre or zone scoping |
| BIO-9 | Low | `apply_soil_amendment` fallback schema over-advertises keys |

## BIO-1 (High) `OUT_OF_WINDOW` rejection is an unregistered code → HARNESS_ERROR

- **Evidence:** `applySoilAmendment` returns `OUT_OF_WINDOW` (`src/farmbench/engine/soil-amendments.ts:102-111, 235-237`); the literal is absent from `src/farmbench/tools/tool-codes.ts`; the dispatcher maps unknown handler codes to `HARNESS_ERROR` and records them in `session.harnessErrors` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **Why it matters:** a late application of biologicals is scored as a harness fault, not an agent rejection.
- **Exact fix:** register `OUT_OF_WINDOW` in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` (`src/farmbench/tools/tool-codes.ts`) or return `STAGE_WINDOW`.
- **Positive regression:** apply at `grain_fill` → status `rejected`, code `OUT_OF_WINDOW`, `harness: false`.
- **Negative regression:** apply at vegetative stage → `OK`, no harness error.

## BIO-2 (High) Prepaid planting path bypasses the amendment record cap

- **Evidence:** `recordPrepaidAmendment` appends a record with no `MAX_AMENDMENTS_PER_FIELD` check (`src/farmbench/engine/soil-amendments.ts:439-475`); the invariant rejects more than six (`src/farmbench/engine/state/invariants-extra.ts:497-500`); the caller is planting completion for a treated seed lot (`src/farmbench/engine/crop-completion.ts:1239-1253`).
- **Why it matters:** a legal planting after six prior amendments writes a seventh record and the next invariant sweep throws, turning a valid action into a run-level failure.
- **Exact fix:** apply the same cap (and pruning) in `recordPrepaidAmendment`, or make the invariant tolerate the prepaid record; ideally return a clean refusal at planting.
- **Positive regression:** six records + treated-seed planting → either a clean refusal or an accepted, invariant-valid record.
- **Negative regression:** five records + treated-seed planting → accepted and valid.

## BIO-3 (Medium) Expired amendment records never pruned; record cap becomes permanent

- **Evidence:** records are only appended (`src/farmbench/engine/soil-amendments.ts:355, 473`); the cap is checked first (`:246-249`); no removal exists in `src/`.
- **Why it matters:** six lifetime applications permanently disable amendments on that field.
- **Exact fix:** prune expired records (or exclude them from the cap count) before the cap check.
- **Positive regression:** six expired records + a new application → accepted.
- **Negative regression:** six active records → still `RECORD_CAP_EXCEEDED`.

## BIO-4 (Medium) Economics not evidenced

- **Evidence:** provisional efficacy bands (`src/farmbench/engine/soil-amendments.ts:47-64`); no committed fixed-seed biological-response benchmark.
- **Why it matters:** profitability cannot be claimed from source.
- **Exact fix:** add a committed fixed-seed response benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** the committed report reproduces the same net return for seed 42.
- **Negative regression:** untreated control returns less by a documented margin.

## BIO-5 (Low) Duplicate price authority (profile vs catalog)

- **Evidence:** `AMENDMENT_PROFILES[*].costCentsPerAcre` (`src/farmbench/engine/soil-amendments.ts:47-64`) is unread by settlement, which uses the catalog (`:91-100, 239-278`; `soil_amendment.json:44-67`).
- **Why it matters:** two numbers can drift.
- **Exact fix:** delete the profile cost or assert equality with the catalog.
- **Positive regression:** a catalog edit changes the charge and reported cost.
- **Negative regression:** unchanged catalog → identical behavior.

## BIO-6 (Low) `MISSING_INVENTORY` is an unregistered code (latent)

- **Evidence:** returned at `src/farmbench/engine/soil-amendments.ts:290-292` when `requireInventory` is true; absent from `src/farmbench/tools/tool-codes.ts`; the current tool never passes the option (`src/farmbench/tools/registry/soil-amendments.ts:63-68`).
- **Why it matters:** future inventory-required callers would produce `HARNESS_ERROR`.
- **Exact fix:** register the code or reuse `INSUFFICIENT_INVENTORY`.
- **Positive regression:** future call with no stock → clean rejection.
- **Negative regression:** stocked call → unchanged.

## BIO-7 (Low) Partial inventory ignored in favour of a full cash charge

- **Evidence:** `consumeAmendmentInventory` returns `null` unless the full acreage is covered (`src/farmbench/engine/soil-amendments.ts:113-155`); the handler then charges full cash (`:279-300`).
- **Why it matters:** partial stock is stranded while the agent pays again.
- **Exact fix:** consume available stock and charge only the shortfall, or refuse naming it.
- **Positive regression:** 20 acre-units stocked, 40-acre field → 20 consumed + cash for 20.
- **Negative regression:** full stock → today's inventory-only posting.

## BIO-8 (Low) No acre or zone scoping

- **Evidence:** charge and record use `field.acres` unconditionally (`src/farmbench/engine/soil-amendments.ts:277, 282`).
- **Why it matters:** a zone or partial-field treatment cannot be expressed.
- **Exact fix:** accept bounded `acres`/`zoneId` and scale the charge and effect.
- **Positive regression:** 10 of 40 acres → quarter charge.
- **Negative regression:** omitted acres → whole field.

## BIO-9 (Low) `apply_soil_amendment` fallback schema over-advertises keys

- **Evidence:** `schemaWithExtraArgs` merges `fallbackArgKeysFor` including `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/registry/schema-extras.ts:20-46`).
- **Why it matters:** the model sees keys the handler never reads (F-I4).
- **Exact fix:** add an explicit `apply_soil_amendment` key list to `TOOL_ARG_KEYS_BY_NAME`.
- **Positive regression:** schema keys equal the handler surface (`tests/unit/tool-schema-parity.test.ts`).
- **Negative regression:** legacy camelCase aliases still validate.
