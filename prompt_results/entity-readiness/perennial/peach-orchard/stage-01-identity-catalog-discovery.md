# Stage 1 — Identity, catalog exclusion and discovery

**Verdict: fully functional.** Evidence class: `source-verified` (no runtime probe).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_perennial_profiles` and `get_perennial_status` registered once (`tools/registry/perennial-blocks.ts:553–607, 609–705`), phase `'*'`, read-only. |
| Reachable | Pass | No availability predicate or domain prerequisite on either tool; `availableToolsForState` admits them in every phase (`tools/registry.ts:1054–1088`). |
| Executed | Pass | Handlers read `PERENNIAL_PROFILES` / persisted `field.perennialBlock`; no caller input enters identity. |
| Effective | Pass | Profile facts drive cost, windows, bearing, yield, price, grade and biennial strength; state-derived display. |
| Observable | Pass | `get_perennial_profiles` publishes `noMonetizationPath`/`inHorizonSaleOutlet`/`yearsToBearing`; status publishes block record. |
| Settled | Pass | No settlement in discovery. |
| Repeatable | Pass | Pure reads. |

## Complete trace

- **Public tools / schema:** `get_perennial_profiles` (no inputSchema, generated closed
  provider schema, `action: 'get_perennial_profiles'`, phase `'*'`, `readOnly: true`);
  `get_perennial_status` (same). `establish_perennial_block` accepts `cropId`/`crop`/
  `crop_id` alternatives (`perennial-blocks.ts` tool entry 148–200).
- **Registration / availability:** `perennialBlockToolEntries` spread into `TOOL_REGISTRY`
  (`tools/registry.ts:159`); uniqueness asserted at construction (908–917); both reads pass
  `isAgentAdmitted` (962–970) and `isToolAvailableInPhase` for `'*'`.
- **Handler / engine mutation:** `get_perennial_profiles` maps `Object.entries(PERENNIAL_PROFILES)`
  (567–604); `get_perennial_status` maps persisted blocks (620–692). No mutation.
- **Identity predicates:** `PERENNIAL_PROFILES.peach` (`engine/perennial-blocks.ts:146–161`)
  has chill 800, dormancy 350–60, thin 90–150, bearing 3, biennial 0.12, target 60,
  establishment 1,500,000¢/ac, prune 22,000¢/ac, thin 30,000¢/ac, 15,000 lb/ac, 50¢/lb.
  `isPerennialCropId` (264–266) is `Object.hasOwn(PERENNIAL_PROFILES, value)`;
  `isTrainingSystem` (269–271) checks `TRAINING_SYSTEMS` (234–239).
- **Catalog exclusion:** `catalog/schemas.ts#CROP_IDS` (44–62) lists 17 annual ids and no
  orchard id; `#isCatalogCropId` (92–94) is pure membership. The planting work-order
  handler resolves the crop against the loaded catalog and returns `UNKNOWN_PRODUCT` when
  absent (`tools/registry-work-order-planting.ts:717–725`), so `peach` cannot enter
  `plant_field`.
- **Observation:** `buildObservation` field slice carries `perennialBlock` view derived from
  state (`observe.ts:1185–1201`, `observe-alerts.ts:3901–3929`).
- **Invariants:** `invariants-extra.ts:530–546` validates persisted block crop id, training
  system, day 1..365, crop load 0..100 and history ≤ 4.
- **Settlement:** none.

## Notes

`chillHours = 800` is a code-level profile fact and is not emitted by either public tool;
the engine has no chill-accumulation caller. That is tracked as finding PP-04 in
`findings-and-fixes.md` (Low). It does not break identity, catalog exclusion or discovery.

Display facts are state/catalog-derived: establishment cost, yield and price come from
`PERENNIAL_PROFILES`, and per-block status comes from the persisted block plus profile —
never from caller-supplied values.
