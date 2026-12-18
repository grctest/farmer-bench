# Stage 5 — Treatment

**Question:** do `spray_field` and `install_wildlife_control` mutate state and charge the ledger (real state mutation and settlement, not a no-op or notice-only result)?

**Stage verdict: WORKS.** Both treatments are exposed, reachable and functional.

## Design intent

`lat.md/tool-catalog.md#Field and animals` (line 21) registers `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`; `lat.md/tool-plumbing.md#Tool plumbing` (line 7) states handlers return a replacement `FarmState` committed by the dispatcher. `lat.md/precision-agronomy.md#Vertebrate pests` (77): `installWildlifeControl` charges the ledger and refuses duplicate active controls.

## Source evidence

| Claim | Status | Citation |
|---|---|---|
| `install_wildlife_control` registered once, `field_work`, phase `M/A/E`, order 91.2 | source-verified | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` lines 131–179 |
| `get_wildlife_status` registered read-only, phase `*`, order 91.3 | source-verified | `tools/registry/wildlife.ts` lines 180–285 |
| `scout_wildlife` registered order 91.1, `M/A/E` | source-verified | `tools/registry/wildlife.ts` lines 27–130 |
| Ledger debit `crop_protection` / credit `cash` and cash recomputed from ledger | source-verified | `src/farmbench/engine/wildlife.ts#installWildlifeControl` lines 715–747 using `postLedgerEntry` + `accountBalanceCents` |
| Field `wildlife.controls` really appended; unique `WC-*` id; duplicate/expired pruned | source-verified | `wildlife.ts` lines 675–681, 706–735 |
| Result carries threshold economics (`economicThreshold`, `netBenefitCentsPerAcre`, `economicPayback`, catalogue) | source-verified | `wildlife.ts` lines 748–763; echoed through tool at `tools/registry/wildlife.ts:164–176` |
| `spray_field` gates on scouting/threshold, label rate and duplicate product, then creates a work order | source-verified | `src/farmbench/tools/registry/field-work.ts` lines 417–463; `sprayThresholdBlock` at `field-work-resistance.ts:118–219`; `createSprayWorkOrder` at `tools/registry-work-orders.ts:1952` |
| Spray work order posts real cost and resolves machine/operator before activation | source-verified | `tools/registry-work-orders.ts` lines 1963–2131; `lat.md/tool-plumbing.md#Work-order variants` lines 47–51 |

## Live caller chains

- **Install:** `install_wildlife_control` tool → `engine/wildlife.ts#installWildlifeControl` → `postLedgerEntry` + field seam write → dispatcher commit (`src/farmbench/runner/dispatcher.ts#invokeToolCore`) → `assertStateInvariants`. Result state changes `finance.cashCents` and `fields[].wildlife.controls`; invariant caps at `invariants-extra.ts:566–583`.
- **Spray:** `spray_field` tool → gates → `createSprayWorkOrder` → work order effect `{kind:'spray_field'}` → activation settles cost/credits via the machinery/operator path → night agronomy/quality settlement.

## What works

Nothing here is notice-only: both treatments charge cash, write a bounded record, and change the physical model (`wildlifeDamageRemainingForSpecies` reduces damage for targeted species; spray suppression reduces pest pressure). Economic-threshold fields are visible on the install result and enforced by both gates.

## What is missing (minor, not a functional dead end)

- **F5 (Low):** the install schema (`src/farmbench/tools/input-schema-fallbacks.ts:112–117`) declares `enforcePayback`/`enforce_payback`/`advisoryOnly`/`advisory_only`, but the handler reads only `input['advisoryOnly']` (`tools/registry/wildlife.ts:160`). `advisory_only` is mirrored to `advisoryOnly` by `TOOL_ARG_ALIASES` (`registry-types.ts#GENERATED_TOOL_ARG_ALIASES` 251–262), so that spelling works; `enforcePayback`/`enforce_payback` have no handler read and are not echoed in `ignoredArgs`. An agent passing `enforcePayback:false` gets enforcement anyway with no signal. Doc boundary policy (`lat.md/tools.md` line 53) says discarded values must be echoed.

## Fix

Either honour the alias — e.g. `const advisoryOnly = input['advisoryOnly'] === true || input['enforcePayback'] === false || input['enforce_payback'] === false` — or add those keys to `ignoredArgs` in the install result, or remove them from `toolArgFallbackKeys` if intentionally unsupported. No change is needed to the ledger or work-order settlement paths.
