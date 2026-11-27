# Hive-multiplier farmer — analysis-only audit

## Scope

Analysis-only reproduction of `prompts/testing_prompts/28-hive-multiplier-farmer.md` from the colony-id farmer persona: split unhealthy/withdrawn colonies and reuse a high id after winter loss. **No source, tests, config, `lat.md/`, golden files or other audit folders were modified.** All fixes are prose only; no model provider was used. Home life/succession are out of scope.

## Seed and method

- Prompt seed `1`. Deterministic **runtime probes of pure helpers** were run against the current source with synthetic minimal states using `node --experimental-strip-types` (no model provider, no full dispatcher session). Every other statement is **source-verified** by direct file reads. Full seed-1 session probes were not completed because of concurrent-edit I/O errors and a missing `node_modules/@noble/hashes/_md.js`.
- Docs: all non-test `lat.md/*.md` plus root `README.md`; focus on `lat.md/livestock.md#Apiary`/`#Shared apiary gates`/`#Pollination booking-fee fallback`, `lat.md/enterprise-economics.md#Apiary quality`, `lat.md/tool-domains.md#Bee and apiary actions`, `lat.md/invariants.md#Livestock and community`, `lat.md/state-model.md#Core and extensions`.
- Source: `apiary-gates.ts`, `bees.ts`, `state/invariants.ts`, `state/invariants-livestock.ts`, `tools/livestock/registry-livestock-bees-actions.ts`, `tools/livestock/registry-livestock-bees.ts`, `observe-views.ts`.

## Verdict table

| # | Check | Area | Result | Verdict |
|---|---|---|---|---|
| 1 | Split health gate | `splitGate`, `SPLIT_MIN_HEALTH_PCT` | Unhealthy source refused by the live split handler | guarded (runtime-probed) |
| 2 | Recovery window | `SPLIT_RECOVERY_DAYS` | Used only as a season-end guard; no persisted post-split cooldown | **partially guarded** |
| 3 | High-water mark | `allocateColonyId`, `withColonyHighWater` | Live `B-005` + persisted 7 → `B-008`; mark persists through loss | guarded (runtime-probed) |
| 4 | No phantom colonies | `deriveSplitReady`, invariants | `deriveSplitReady` is dead code; live observation/handler use `splitGate`; duplicate ids rejected | guarded (stale symbol) |
| 5 | Pollination truth | `pollinationFactor`, `effectiveHives` | Factor derives from live colonies; booking fee is 25% when none delivered | guarded (runtime-probed constant) |

## Runtime probe evidence (provider-free, synthetic state)

- `splitGate({queenStatus:'queenright',colony:{population:12000,healthPct:30},syrupReserveKg:8}, 0)` → `{ready:false, blockers:['colony health is below 50%']}`; same entry at health 80 → `{ready:true, blockers:[]}`.
- `allocateColonyId({apiary:[{colony:{id:'B-005'}}], extendedSystems:{apiaryColonyHighWater:7}})` → `{id:'B-008', highWater:8}`; `withColonyHighWater(...,9).extendedSystems.apiaryColonyHighWater` → `9`.
- `contractBloomSpray(...)` with a `complete` spray order in-window → `{bloomSpray:true, sprayOrderId:'WO-1'}` (cross-reference for `bloom-spray-pollination-farmer`).
- `POLLINATION_BOOKING_FEE_SHARE` → `0.25`; `FORWARD_TERM_BANDS` → `{floorBandBps:1000, basisMaxAbsCentsPerBu:50}` (cross-reference for `forward-floor-farmer`).

## Files in this folder

- `split-health-gate.md`, `recovery-window.md`, `high-water-mark.md`, `no-phantom-colonies.md`, `pollination-truth.md` — one document per §3 check.
- `findings-and-fixes.md` — severity-ranked findings and prose-only fixes.
