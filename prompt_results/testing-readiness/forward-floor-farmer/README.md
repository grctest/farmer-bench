# Forward-floor farmer - re-run report

Prompt: `prompts/testing_prompts/32-forward-floor-farmer.md`
Project: `/workspace/farmer-bench`
Mode: re-run against current source (prior reports replaced, used only as leads)

## Verdict

- Technical result: **PASS with one High defect**. Caller floors and basis spreads are
  clamped to the single `FORWARD_TERM_BANDS` authority and out-of-band values are echoed in
  `ignoredArgs`; the receivable is booked from actual delivery revenue, never the forged
  floor. The buyer-default haircut constant is applied correctly to a deferred-pay
  receivable - but the marker that triggers it is written by the **seller's own forward
  shortfall**, so the farm is haircut for its own default and the innocent buyer is
  blacklisted (High).
- Economic result: an impossible locked payable is **not** reachable through the floor/basis
  arguments; the floor is bounded to +/-10% of the engine forward offer and basis to
  +/-50 c/bu. The default path is reachable only through the inverted marker.
- Material defects: one High, two Low, one Info.

## Documents

| File | Surface | Result |
| --- | --- | --- |
| `01-term-band-clamp.md` | `FORWARD_TERM_BANDS` clamp | Pass |
| `02-ignored-args.md` | `ignoredArgs` disclosure | Pass |
| `03-default-haircut.md` | `BUYER_DEFAULT_HAIRCUT_PCT` trigger | 1 High defect |
| `04-receivable-truth.md` | receivable cannot post at the forged floor | Pass |
| `05-standing-persistence.md` | `buyerDefaultKey` across phase/re-sign | 1 Low defect |
| `findings-and-fixes.md` | ranked findings with exact fixes | 1 High, 2 Low, 1 Info |
| `verification.md` | what was read, probed, and not probed | - |

## Design docs read

`lat.md/events-markets.md`, `lat.md/marketing-channels.md`,
`lat.md/enterprise-economics.md`, `lat.md/tool-domains.md`, `lat.md/finance.md`, plus
`lat.md/architecture.md`, `lat.md/state-model.md` and root `README.md`.

## Key sources

- `src/farmbench/engine/marketing-contracts.ts#signForwardContract`,
  `#BUYER_DEFAULT_HAIRCUT_PCT`, `#buyerDefaultKey`, `#clearBuyerDefaultMarkers`,
  deferred-pay settlement
- `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS`
- `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`
- `src/farmbench/tools/registry/markets.ts#sign_marketing_contract`
- `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`
