# Stage 4 — Drying decision

The agent needs to call a pre-sale estimate, then actually dry a lot so its quantity, moisture, grade and eventual cash price change. This stage mostly **works**: `estimateDrying` and `grainGradeAfterDrying` are reachable through the `manage_storage` tool, the lot is mutated and the drying charge is posted to cash. The correction is that `grainGradeAfterDrying` is defined in `engine/crop-quality.ts`, not `drying.ts` as the prompt states, and the decision is not surfaced as a labelled pre-sale quote.

## What works

- `manage_storage` exposes `action: 'dry_batch' | 'dry'` (`src/farmbench/tools/registry/storage.ts:425-428`) with `lotId`, optional `targetMoisturePct` and `rateCentsPerBu` (`:437-448`). It calls `planDryerBatch` first (`:459-465`, helper at `src/farmbench/engine/drying.ts:330-368`) so a single call dries only capacity × available hours and leaves the overflow wet (`:543-545`).
- `dryGrainLot` (`drying.ts:220-254`) calls `estimateDrying` (`:234`, defined at `:65-112`) for dry-matter-preserving shrink and cost, then mutates a *new* lot with reduced `quantity`, updated `moisturePct`, re-priced `valueCents` and a new `grade: grainGradeAfterDrying(...)` (`:242-248`). The dispatcher writes that lot into state and posts a balanced `storage`/`cash` ledger entry for the cost, decrementing `finance.cashCents` (`tools/registry/storage.ts:496-526`). This is real state mutation, not a notice.
- `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:798-807`) regrades only `high moisture` lots: ≤15% → `US No. 2` (0% grade discount), ≤18% → `US No. 3` (5% discount), otherwise unchanged. Since `GRADE_DISCOUNTS['high moisture'] = 0.12` (`market-sale-paths.ts:29`), drying a 20% lot to 15% lifts the grade haircut from 12% to 0%, which then reaches the sale price through `settledLotPriceCents`. Live callers: `drying.ts:247`, `drying.ts:656` (aerate path), `tools/registry/storage.ts:478,608`.
- `estimateDrying` has additional live reachability: `storage.ts:902` calls it for a wet-holding/fuel estimate returned to the agent (`storage.ts:995-1007`), and it is re-exported in `public/engine.ts:486` / `public/engine-markets.ts:16`. `aerateGrainLot` (`drying.ts:586-677`) is a second live mutation path that regrades with the same helper (`:656`) and charges fan cost to cash. [[lat.md/crop-operations#Crop operations]] (via [[lat.md/tool-catalog#Field and animals]])
- The elevator avoids double-charging drying in principle: `settle_elevator` subtracts any recorded `dryingFeePaidCents` from the raw drying fee (`tools/registry/logistics.ts:677-697`) — though see Stage 5 for why that seam is inert.

## What is broken or missing for an AI agent

- **No pre-sale "dry this lot" quote tool.** `estimateDrying` is reachable only through `manage_storage action='estimate'` wet-holding math (`storage.ts:812,902`) or by calling the `dry_batch` mutation itself; the agent cannot get a side-by-side "dry now pays X net vs sell wet pays Y net" number before spending cash. The full estimate is returned *after* the mutation (`storage.ts:529-540`).
- **The regrade is narrow and opaque.** `grainGradeAfterDrying` ignores lots whose grade is already `sample`, `feed`, `malting` or `light test weight` (`crop-quality.ts:802`), and it never yields `US No. 1`. An agent cannot see this rule through any observation; it must infer grade changes from the post-dry `get_inventory` result.
- **`grainGradeAfterDrying` is misattributed in the audit prompt** to `src/farmbench/engine/drying.ts`; `drying.ts` merely imports it at `:3`. A tool-builder following the prompt literally would edit the wrong file. The doc [[lat.md/crop-operations#Crop operations]] names `estimateDrying` in `drying.ts` but never names the regrade helper.
- **The drying fee/capacity constants are provisional.** `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500` (`drying.ts:33`) and the default rate of 8¢/bu (`drying.ts:223`, `storage.ts:448`) are the numbers an agent must plan against; the catalog grain-handling fee (corn 4–8¢/bu/point) is a different charge applied later at the elevator, so two distinct "drying" prices coexist.

## How to fix

- Add a read-only `get_drying_quote` tool that calls `estimateDrying`, `grainGradeAfterDrying` and the elevator shrink/fee helpers against a lot id and returns `netIfDryCents` vs `netIfWetCents` with `enablingTool: 'manage_storage'` / `action: 'dry_batch'`. This makes the decision observable before cash is spent.
- Correct the prompt/doc reference: point `grainGradeAfterDrying` at `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, and add it to [[lat.md/crop-operations#Crop operations]] so the live regrade rule is documented where agents look.
- Persist the drying charge on the lot as `dryingFeePaidCents` (matching the reader at `tools/registry/logistics.ts:682`) so the double-charge guard actually fires, and echo the regrade (`gradeBefore`, `gradeAfter`) in the `dry_batch` response and in `get_inventory`.

## Evidence

Source-verified: `src/farmbench/engine/drying.ts:3,33,65-112,220-254,330-368,586-677`; `src/farmbench/engine/crop-quality.ts:798-807`; `src/farmbench/tools/registry/storage.ts:425-448,459-540,543-545,812,902,995-1007`; `src/farmbench/tools/registry/logistics.ts:677-697`; `src/farmbench/engine/market-sale-paths.ts:29`; `src/farmbench/public/engine.ts:467,486`. Seed-1 driver probe crashed before any lot was observed at runtime (see README); findings are source-verified.
