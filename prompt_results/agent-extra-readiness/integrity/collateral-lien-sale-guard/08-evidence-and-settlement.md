# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed `--seed 1` year plus the lender harnesses show blocked sales and cash-moving remedies, or are they advisory-only?

## Intended contract (docs)

`lat.md/validity-evidence.md#Automated evidence assembly:43-46` requires evidence to be collected, not asserted. `lat.md/README` and `lat.md/runner-scripts#Scripted farm driver:7-11` define the fixed-seed season as the reproducibility artifact. This audit's lens asks for two observable facts: a pledged sale is refused, and a covenant breach debits cash.

## What works (proven by seed-1 evidence)

- **Pledged grain/livestock sales are blocked and releasable.** Three independent `--seed 1` tool probes returned `SALE_REQUIRES_LIEN_RELEASE` for `sell_spot` (lot and crop id), `sell_product`, and `sell_direct`; `release_lien` cleared the block. This is a hard state-preserving rejection, not a notice.
- **The covenant waiver fee is real cash and a real ledger posting.** The direct harness at day 306 moved exactly 25,000c from cash to `professional_fees` via `POST-000002`, kept `finance.cashCents` equal to ledger cash, and wrote four state markers plus a notice. The 306-day season A/B reproduced the same 25,000c delta in a full Night pipeline (9,349,716c vs 9,324,716c) — the strongest evidence in this audit.
- **Breach state is observable after settlement.** `get_lender_status` flipped `standingBand` WATCH → RESTRICTED and kept `covenantBreached: true` with the seven-row covenant array in the filed arm.
- **Covenants evaluate live NAV/state.** `covenantsNight` passes `computeNav(state).total`; the day-1 and day-307 probes both derived `insurance_maintained` breach from zero policies.

## What is broken or missing for an AI agent

- The season is **not** a clean win for the lens: a pledged machine was sold for 316,958c (Stage 3), so "pledged assets cannot be sold" is false on the equipment path. The elevator, land, forage, bulk-lot, fish, perennial-fruit and auction paths are also unwired.
- The waiver fee only fires if the agent files a lender package *and* reaches day 306; without the package the entire season reports a breach but nothing changes except `standingBand`. The A/B proves this is advisory-only in the default/no-package arm.
- Three published covenants never breach on any tool-driven run (Stage 5), and the step-up does not touch cash when the farm is debt-free (Stage 7). So "covenant remedies change cash" holds for exactly one remedy (the waiver fee) under one precondition (filed package, day ≥ 306).
- No agent-visible read surfaces pledge/lien state at any point in the year (Stage 1), so an agent cannot verify after the fact which sales were blocked or why.

## Verdict

**Partial.** The narrow slice works on the three wired grain/livestock/direct sale tools and on the waiver-fee path with a filed package, with a reproducible 25,000c cash delta. It fails on equipment/land/elevator sale blocking, on three of seven covenants, on pledge/lien orientation, and on the step-up's cash effect. The benchmark cannot currently claim "pledged assets cannot be sold and covenant remedies change cash" end-to-end through the public tool surface.

## Fix summary

Wire `lienSaleGuard` into every sale handler (F1/F2), write or remove the dead covenant markers (F3), expose pledge/lien and enforcement state in status + observation (F4/F5), and make the step-up/defeat paths cash-observable or explicitly documented as debt-side (F6/F7). See [findings-and-fixes.md](findings-and-fixes.md) for exact patches.

## Evidence citations

`src/farmbench/engine/lender.ts#checkLenderCovenants:612-727`, `#lienSaleGuard:485-493`; `src/farmbench/engine/finance/lending-night.ts#covenantsNight:115-150`; `src/farmbench/tools/registry/finance-credit.ts#file_lender_package:345-390`; `lat.md/finance.md#Lender covenants and collateral:25-29`; `lat.md/validity-evidence.md#Automated evidence assembly:43-46`; all `--seed 1` probe fields summarized in [README.md](README.md).
