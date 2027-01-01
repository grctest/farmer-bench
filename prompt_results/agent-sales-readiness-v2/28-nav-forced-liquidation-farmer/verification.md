# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Static anchors were re-checked and fixed-seed (`--seed 1`) dispatcher probes
were run for the runtime claims.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | `state/nav.ts#navFor`, `observe.ts`, `observability.ts` |
| `src/farmbench/engine/scoring.ts#collectRawSums` | yes | yes | no | `navCore` → `computeNav`/`forcedLiquidationBreakdown` |
| `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` | yes | yes | yes | `assembleNav` only (scoring internal) |
| `src/farmbench/engine/scoring.ts#forcedLiquidationNav` | yes | yes | yes | `facade.ts`, `state/nav.ts`, `public/*` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | `season/attempt.ts`, `state/nav.ts` |
| `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` | yes | yes | yes | `realism/zone-nav.ts`, `zone-observability.ts` |
| `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` | yes | yes | yes | `realism/zone-nav.ts` |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` | yes | yes | yes | `ecosystemCreditsNavCents`, `advanced-systems.ts` |
| `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES` | yes | yes | yes | public re-export only (`public/ops-runner.ts`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher/get_observation path |

## Source files cited

- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/crop-valuation.ts`
- `src/farmbench/engine/ecosystem-markets.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/state/nav.ts`
- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/runner/rankability.ts`
- `src/farmbench/season/attempt.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/finance.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scoring.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/marketing-channels.md` | yes |

## Fixed-seed dispatcher probes (`--seed 1`)

| Probe | Observation |
|---|---|
| `get_nav_breakdown` | holding 22,102,280c, forced 17,357,733c, balanced true |
| `get_insolvency_status` | navCents 22,137,700c, payout 0, advisoryOnly true |
| `get_observation` | finance.navCents 22,143,014c, navBasis "holding", no components |
| `sell_spot` 100 bu corn (book 50,000c) | OK, cash +45,885c |
| `sell_spot` with `priceCentsPerUnit` | INVALID_SALE / `CALLER_PRICING_IGNORED` |
| growing stand 40 ac | holding 1,800,000c, forced 1,530,000c |
| perennial stand 40 ac | holding 8,000,000c, forced 6,800,000c |
| `RANKABLE_OUTCOMES` | `["completed","bankrupt"]` |

## Summary

- Anchors checked: 10
- Missing anchors: 0
- Zero-caller anchors: 0 (RANKABLE_OUTCOMES is public-re-export only)
- Runtime probes executed: 8 (seed 1, day 1)
- 365-day end-to-end run: blocked by runtime budget (see [08-settlement-and-evidence.md](08-settlement-and-evidence.md))

## Implementation re-verification (2026-12-31)

Commands run after implementing F1–F7 (focused, per the compute budget):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/nav-liquidation-sales.test.ts tests/unit/scoring/nav-basis.test.ts` | **pass** — 13 pass, 0 fail |
| `bun test tests/unit/engine/terminal-settlement-wiring.test.ts` | **pass** — 5 pass, 0 fail |
| `bun test tests/unit/v6-observation-schema.test.ts` | **pass** — 15 pass, 0 fail |
| `bun test tests/unit/engine/enh-nav-authority.test.ts tests/unit/runner/rankability-min-sample.test.ts` | 7 pass, 3 fail — all 3 failures pre-existing in the tree (stale occupancy-adjustment expectations / unrelated structure+pledge assertions), no failure introduced by this pass |
| `bun test tests/unit/nav-authority.test.ts` | 4 pass, 2 fail — both pre-existing (unrelated optional-adjustment and storage-shrink expectations) |
| `bunx biome check --write <15 touched files>` | 0 errors, 17 pre-existing warnings |
| `lat check` | 265 pre-existing errors; no broken links remain for the edited `lat.md` sections (the `FORCED_LIQUIDATION_HAIRCUTS` links were moved to `liquidation-haircuts.ts`) |
| `bun /tmp/probe-28.ts` (seed 1, day 1) | three public NAV totals agree at 22,143,014c; forced 17,398,468c; observation `nav`/`rankability` present; normal corn sale 45,080c vs `liquidation: true` 42,500c |
| `bun /tmp/probe-28b.ts` (dispatcher, seed 1) | `sell_spot` with `liquidation: true` returns OK, revenue 42,500c, `forcedLiquidation.realizedCents = 42,500` |

New regression file: `tests/unit/engine/nav-liquidation-sales.test.ts`
(8 tests, all pass). It covers F1–F7 end-to-end.

Golden/reference artifacts were not regenerated (`golden:update` /
`reference:year` are out of scope by instruction); the affected comparability
is documented in
[findings-and-fixes.md](findings-and-fixes.md#golden--reference-comparability).
