# Root-crop storage specialist — agentic readiness audit (v4)

A fresh, current-state audit of whether a potato/sugar-beet agent — where the edge is curing, storability, blight/cure outcomes and root storage rather than grain drying — can run a coherent 365-day season through FarmBench's public tool surface. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: the seven stages of `prompts/24-root-crop-storage-farmer.md` §3 — orientation, acquisition/planting, tending, harvest, cure/store, sale, profit; graded lots, storage quality decay, capacity/units and sale settlement.
- Out of scope: grain/elevator depth, livestock, apiary and value-added processing except where they share storage or sale plumbing; home life and succession.

## Method

1. Read the prompt in full, the v3 folder, v1/v2 for reference, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation). `lat search` returned nothing (no LLM key); direct doc reads and `lat locate` were used.
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding and confirmed the current symbol/line (`storage.ts`, `crop-quality.ts`, `markets.ts`, `market-channels.ts`, reference baseline).
3. Follow-up after the intervening commit: re-verified the reference artifact, the bidirectional profitability-flag checks, and every still-open finding against current `src/...`; no still-open finding was closed by the landed change set.
4. **Runtime limit:** no new fixed-seed dispatcher probe was run; findings are "source-verified, runtime not re-probed". No probe result is fabricated.

## Fresh bottom line

The root-crop loop **works end-to-end for both potatoes and sugar beets**, and the formerly-open late-storage edge case is now **FIXED**: `store_root_crop` preserves the harvest-set `storedYearIndex`/`storedDay` instead of resetting them to the clock (`src/farmbench/tools/registry/storage.ts:1441-1454`), so stored shrink no longer freezes (v3 V3-1). The benchmark profitability blocker (**NEW-5**) is only **PARTIAL** — the reference is 2/3 profitable (seed 1 unprofitable) with published flags verified bidirectionally against recomputed profit (`docs/reference/scripted-year-baseline.json:14-44`, `scripts/check-reference-year.ts:13,40-55`), and no root-only full-season baseline exists.

All other formerly open functional blockers remain closed: unit-mismatch crash, cold-seedbed zero-yield refusal, hidden blight/rotation state, crop-indexed blight label, grade regrading on decay, settled-value pricing, capacity auto-provisioning and specialist harvest activation. The only residual is **RC8b (Low)**: `sell_product` still redirects crops to `['sell_spot','settle_elevator']` (`src/farmbench/tools/registry/markets.ts:597`), `sell_direct` selects the first matching lot with no `lotId` (`src/farmbench/tools/registry/market-channels.ts:341-346`), and bin spoilage remains grain-shaped. No NEW or REGRESSED defect found.

Verdict: root storage is end-to-end operable, money-correct and now free of the late-store decay trap; the remaining items are channel/bookkeeping advisories and a root-specific evidence gap.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RC1 | Critical | FIXED | Stored-crop shrink writes safe-integer quantities. |
| RC2 | Critical | FIXED | Beet harvest lots carry storability/curing/loss data. |
| NEW-1 | Critical | FIXED | `store_root_crop` rejects unit mismatch; auto-provisions capacity. |
| RC3 | High | FIXED | Root capacity auto-provisioned; storage lever advertised. |
| RC4 | High | FIXED | Default root harvest activates via specialist/fallback. |
| RC5 | High | FIXED | Blight/rotation/plough state exposed; rotation checked at planting. |
| RC6 | High | FIXED | Crop-indexed `fungicide-blight` label/product. |
| NEW-2 | High | FIXED | Cold-seedbed root planting returns `COLD_SEEDBED_ZERO_YIELD`. |
| NEW-4 | Medium | FIXED | Scout publishes cure-driving blight pressure. |
| NEW-3 | Medium | FIXED | Rock/header damage helpers wired into production. |
| RC7 | Medium | FIXED | `get_soil_status` alias and prompt `lotId` cheat-sheet. |
| RC8 | Medium | FIXED (core) | Grade regrades on decay; settled value reaches cash. |
| V3-1 | Medium | FIXED | Late store no longer resets decay clock. |
| NEW-5 | High | PARTIAL (benchmark) / still-open | Seed 1 unprofitable, seeds 2–3 profitable; no root-only baseline. |
| RC8b | Low | still-open | `sell_product` redirect, `sell_direct` lot targeting, bin spoilage grain-shaped. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field status, crop guide, soil/pH, profit levers |
| [stage-2-acquisition-and-planting.md](stage-2-acquisition-and-planting.md) | Seed ordering, planting, rotation, cold-seedbed gate |
| [stage-3-tending.md](stage-3-tending.md) | Blight pressure, spray label/REI, scouting, irrigation |
| [stage-4-harvest.md](stage-4-harvest.md) | Graded lots, blight/cure/sugar quality, damage |
| [stage-5-cure-and-store.md](stage-5-cure-and-store.md) | `store_root_crop`, capacity/units, decay, V3-1 closure |
| [stage-6-sale.md](stage-6-sale.md) | `sell_spot`, direct channels, grade cash, RC8b |
| [stage-7-profit.md](stage-7-profit.md) | Enforced floor and root evidence gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — terminates the run or makes the root-storage enterprise impossible.
- **High** — silently destroys value or exposes a documented root decision as unreachable.
- **Medium** — degraded information, comparability or a recovery path.
- **Low** — advisory residual with a working workaround.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
- **PARTIAL** = benchmark/partial fix landed with a named residual; treated as still-open for readiness.
