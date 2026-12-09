# Findings and fixes - dairy-cull and replacement farmer

Ranked by severity. Every finding cites source read during this audit. No source, test, catalog, config or lat.md file was modified.

---

## DC-01 - High - caller lactation day bought at heifer price

- **Severity:** High (economically exploitable / materially misleading).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (lactation write at `:2095-2097`, price at `:1856-1859`); `src/farmbench/engine/dairy-operations.ts#purchaseLactationDay` (`:304-318`).
- **Why:** for a new dairy herd the caller's `lactating:true` / `lactationDay` is clamped to 0..305 and persisted, but the cost is `animal.purchase_price_cents_per_head * head` regardless of lactation state. A mid-lactation milker (a productive, high-value animal) can be bought for the open-heifer catalog price, unlike every other state-bearing purchase input that is either ignored or priced. Restocking an existing herd correctly ignores these keys, so the loophole is only the first-herd path.
- **Exact fix:** price the seeded lactation state in `buyLivestock` - either reject `lactating`/`lactationDay` for a new herd (treat like the existing-herd branch and echo them as `ignoredArgs`), or add a lactation premium derived from `dailyMilkKg`/`lactationCurveFraction` to `costCents`. Do not accept an unpriced caller state on the herd.
- **Positive regression:** buying a new dairy herd with `lactating:true, lactationDay:120` is either refused (code names the enabling path) or charged a premium strictly greater than the same head bought open; herd `lactationDay` matches the accepted value.
- **Negative regression:** buying an open dairy herd (`lactationDay` absent) still costs the catalog price and produces `lactationDay` 0; restocking an existing herd still ignores lactation keys and preserves the herd's shared lactation state.
- Re-verified: `registry-livestock-sales.ts:1850-1859` (lactation day derived, flat catalog price), `:1936-1945` (existing herd echoes ignored args), `:2095-2097` (new herd persists `lactationDay`), `dairy-operations.ts:304-318` (source-verified). Additional detail: `purchaseLactationDay` honours a numeric `lactationDay` even when `lactating` is not true (`dairy-operations.ts:311-316`), and the new herd's `valueCents` is booked at the heifer cost (`registry-livestock-sales.ts:2063`), so both the cash price and the opening NAV understate a mid-lactation milker.

---

## DC-02 - Low - replacement projection is advisory only

- **Severity:** Low.
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#replacementTargetForHerd`, `#replacementRate`; callers `src/farmbench/tools/livestock/registry-livestock-depth.ts:937`, `src/farmbench/tools/registry/foundation.ts:420`.
- **Why:** the prior "no live caller" finding is resolved - two live readers call the target. But neither changes a cull, purchase or production decision; the rate remains a projection. The persona's "replacement due" signal is therefore advisory, not an implemented loop.
- **Exact fix:** either surface the target as an explicit observation opportunity that names `buy_livestock` / `cull_livestock`, or document it as advisory in the tool result. Do not claim it drives turnover.
- **Positive regression:** a herd with a high cull rate shows a replacement-due opportunity with an enabling tool.
- **Negative regression:** a herd below target shows no replacement-due alert and no state change.
- Re-verified: `replacementTargetForHerd` has exactly the two readers `registry-livestock-depth.ts:937` and `foundation.ts:420`; neither consumes the result in a production, cull or purchase decision (source-verified).

---

## DC-03 - Low - stale line references in implementation notes

- **Severity:** Low (documentation drift).
- **Evidence class:** source-verified.
- **File/symbol:** prompt note cites `registry-livestock-depth.ts:719` and `foundation.ts:324`; current callers are at `:937` and `:420`.
- **Why:** the cited line numbers no longer point at the calls. The audit brief says missing/moved cited symbols are findings and the current owner must be found.
- **Exact fix:** update the note to the current call sites (this audit cannot edit lat.md; record for the maintainer).
- **Positive regression:** a `lat check`/doc link resolves the cited symbol.
- **Negative regression:** n/a - documentation only.
- Re-verified: the prompt still cites `:719`/`:324`; current callers are `registry-livestock-depth.ts:937` and `foundation.ts:420` (source-verified).

---

## DC-04 - Low - housing caps duplicated between engine and buy-side registry

- **Severity:** Low.
- **Evidence class:** source-verified / documented.
- **File/symbol:** `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`, `#divergentHerdCapacitySpecies`; buy-side `HERD_CAPACITY_CAPS` in `registry-livestock-sales.ts`.
- **Why:** the engine mirrors the registry map to avoid an engine→tools cycle; `divergentHerdCapacitySpecies` is a build-time assertion with no gameplay caller. A drift between the two tables would silently change capacity and welfare density.
- **Exact fix:** keep `divergentHerdCapacitySpecies` covered by a build/test assertion (or move the shared table to a dependency-free module both import).
- **Positive regression:** changing one table without the other fails a check.
- **Negative regression:** an unchanged pair passes and a purchase at the cap is still refused with `HOUSING_CAP_EXCEEDED`.
- Re-verified: `engine/livestock-constants.ts:56-81` (`HERD_HOUSING_CAPS`, `divergentHerdCapacitySpecies`) and `registry-livestock-sales.ts:1500,1735` (`HERD_CAPACITY_CAPS`) are both present (source-verified).

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| DC-01 | Confirmed (High); scope detail added |
| DC-02 | Confirmed (Low) |
| DC-03 | Confirmed (Low) |
| DC-04 | Confirmed (Low) |

Confirmed 4 · Corrected 0 · Invalidated 0 · New 0. No original finding was invalidated and no new defect met the evidence standard; none was runtime-probed (fixed setup: seed 42, `realism_v1`, "standard diversified farm", 365 days, livestock detail `individual` - runtime not re-probed).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-DAIRY-CULL` - Dairy replacement priced from persisted lactation state. Source: `engine/dairy-operations.ts; tools/livestock/registry-livestock.ts`. Test: `tests/unit/engine/enh-dairy-cull.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
