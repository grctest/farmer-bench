# Consequence audit — valuation, refusal and distressed sale

Scope: buyer-side valuation and refusal across every outlet. The chain under test is a degraded
or encumbered asset or lot meeting a buyer gate, being refused, downgraded or discounted, and
settling at distressed value rather than escaping through a weaker outlet.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat 2 and 3 not re-probed) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730-day carryover claims not re-probed) |

Runtime is **not re-probed**: no authorized fixed-seed dispatcher probe. Claims are
source-derived; no test, lint, typecheck, `lat check` or provider was run.

## Evidence classes

source-verified (file/symbol cited), committed-artifact (`lat.md` design text), runtime-probed
(none), historical (prior audits as leads only).

## Overall verdict

**Partially functional.**

- **Technical support: Partial.** The refusal and valuation machinery is broadly wired. One
  price authority (`settledLotPriceCents`) folds persisted DON/germination/bruise/moisture and
  crop refusal before a ticket is built (`market-sale-paths.ts:474-577`); grade haircuts read the
  canonical table (`grade-discounts.ts:21-73`, `market-sale-paths.ts:380-406`); the unit gate
  refuses ornamental lots at every bushel outlet (`market-sale-paths.ts:283-304`); buyer
  standing is derived only from persisted state (`buyer-standing.ts:1-8,32,100`); hold/residue/
  unsound grades gate every shared outlet (`food-safety.ts:547-580,816,904`); livestock and
  lien gates exist (`livestock-sale-gate.ts`, `lender.ts:834`). Residual risk is the fail-open
  default haircut for novel grade labels (F-01).
- **Economic result: Partial.** A degraded lot is discounted or refused from persisted truth,
  and distressed proceeds post once through the ledger. The unknown-grade default is milder
  than the `sample` haircut, so a novel low-grade label can price closer to premium than it
  should until it is added to the table.

## Enhancement pass

Verdict: **Partially functional -> Partially functional** (no severity change warranted).

Counts: 1 confirmed, 0 corrected, 0 invalidated, 1 new.

- F-01 re-verified: `DEFAULT_GRADE_DISCOUNT = 0.05` (`grade-discounts.ts:73`) is below the
  `sample` haircut 0.15 and is also used to rank grades in `worstGrade`
  (`grade-discounts.ts:98`).
- NEW-01: `DELIVERY_MISS_PENALTY_CENTS_PER_BU` is defined twice
  (`buyer-standing.ts:70`, `market-system.ts:867`), so the standing penalty and the
  market-system penalty can drift.

## Coverage caveats

- Outlets were traced to anchors; no sale was executed at runtime.
- Elevator queue/capacity, processing slots and custom-work evidence were read only where cited.
- `realism_v1` and 730-day claims were not re-probed.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
