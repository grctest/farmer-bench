# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- The grade haircut reduces the price inside `spotQuoteForLot` and inside the
  elevator ticket net; both post cash through `sellSpotLot`/`settle_elevator`,
  and inventory is consumed. Buyer standing moves on limit fills.
- NAV carries unsold lots at their graded market value, so the haircut is
  visible before sale too.
- Grades and haircut rates are deterministic; a fixed seed reproduces the same
  settlement.
- No committed `--seed 1` artifact isolates a grade change; no targeted probe
  was run here.

## Verdict

**Not cosmetic.** Real cash transmission is source-verified. Missing evidence:
a probe showing a regrade (e.g., dry high-moisture → US No. 1) changes the
settled amount at both outlets, and a cross-outlet equality check (F1).

## Evidence

Source-verified: `engine/markets.ts#sellSpotLot`,
`engine/elevator.ts#buildSettlementTicket`,
`tools/registry/logistics.ts` (`settle_elevator`).
Committed-artifact: `lat.md/enterprise-economics.md` "Chains and sale paths".
Runtime-probed: none.
