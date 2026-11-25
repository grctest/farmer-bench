# Stage 7 — Profit

**Prompt requirement:** does a fixed-seed 365-day year reward careful, hazard-aware siting and punish lethal sites, or are siting scores cosmetic?

## What works

- Siting reaches value: `valueCents` is scaled by `(1 - sitingHazard)` every tick (`src/farmbench/engine/bees.ts:1167-1173`), honey/forage are reduced by the same factor (`:952-972`), and buyer standing/complaints can be affected by uncoordinated spray (`:1320-1336,1408-1425`). These are real NAV and cash paths.
- Relocation is priced (`repositionCost`, `professional_fees`/`cash` ledger) and move stress is applied, so careful siting has a real cost/benefit shape (`registry-livestock-bees-actions.ts:104-123,1077-1101`).
- The reference-year artifacts recompute profitability flags (`docs/reference/scripted-year-baseline.json`; [[lat.md/scoring#NAV and outcomes]]).

## What is broken / missing for an AI agent

- **No fixed-seed siting experiment exists.** `apiary_season_loop` only inspects (`runner/lifecycle-drivers.ts:765-772`); `docs/reference/scripted-year-baseline.json` has no siting/drift scenario; `environmental_steward/neglect` drivers do not transform apiary placement state (`runner/lifecycle-drivers-environmental.ts:126-154`).
- Because the agent cannot score a candidate site before placement (stages 1–2) and cannot enter a hazard site via the documented `site` argument (stage 4), a "hazard-aware siting" strategy is not executable purely through advertised tool semantics; the consequences are discoverable only through trial and post-hoc observation.
- Drift is conditional on unrelated spray work (stage 5), so a bee-only run may avoid the main lethal hazard by simply not spraying, further weakening the siting skill signal.
- README profit figures disagree with the committed baseline (doc drift).

## How to fix

1. Add a `hive_siting` lifecycle driver with careful (yard/near_bloom, briefed night move) vs hazardous (stock_route/spray_adjacent) arms on seed 1; assert higher honey revenue, higher hive value and higher terminal NAV in the careful arm net of move costs.
2. Add a reference-year siting/drift mechanic scenario.
3. Implement the candidate-site scoring tool from stage 1 so the strategy is playable before commitment.
