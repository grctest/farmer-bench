# Default haircut — forward-floor farmer

## Verdict

**Guarded.** A buyer default applies a permanent 50% receivable haircut, a blacklist and a reputation hit.

## Design intent (lat.md)

- `lat.md/marketing-channels.md#Forward contracts and collections` (`:29-33`) says `[[src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT]]` prices a permanent default loss at the published recovery rate.
- `lat.md/enterprise-economics.md#Options and negotiation` (`:43-49`) says standing widens/tightens quotes and cannot be bypassed by aliases.
- `lat.md/finance.md#Credit and debt` (`:25-29`) covers receivables and distress draws.

## Source verification (source-verified)

- `src/farmbench/engine/marketing-contracts.ts:142` — `BUYER_DEFAULT_HAIRCUT_PCT = 0.5`; `:150` — `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30`; `:157` — `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`; `:160` — 30 reputation points restored on a granted appeal. The 0.5 value was **not** runtime-probed in this folder.
- `src/farmbench/engine/marketing-contracts.ts:776-784` — for a due receivable with a `buyerDefaultKey(contract.id)` marker, `haircutCents = round(receivableCents × 0.5)` and only `receivableCents − haircutCents` is collected; the ledger memo names the haircut.
- `src/farmbench/engine/marketing-contracts.ts:836-852` — the default book keeps the recoverable amount over the 30-day window with 0% recovery, so the haircut is permanent absent a successful appeal.
- `src/farmbench/engine/marketing-contracts.ts:1266-1290` — on default/shortfall the buyer is added to `extendedSystems.marketSalePaths.blacklistedBuyers`, `recordDefaultReputation` is called, and a `buyerDefaultKey(contract.id)` marker is appended to `programsState.applications`.
- `src/farmbench/engine/marketing-contracts.ts:473-478` — `signForwardContract` refuses a blacklisted buyer with `BUYER_BLACKLISTED` before creating a new contract.
- `src/farmbench/engine/reputation.ts:255` (`recordDefaultReputation`) and `:106` (`reputationPriceMultiplier`, runtime-probed `[0.95, 1, 1.05]` for scores 0/50/100) implement the standing side.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** default on delivery → 50% of the receivable is written off, buyer blacklisted, reputation reduced, a 30-day collection item posted with 0% recovery; a later re-sign attempt with that buyer returns `BUYER_BLACKLISTED`.
- **Rejection codes:** `BUYER_BLACKLISTED`, `BUYER_DEFAULT`-related collection outcomes; appeal through `appeal_contract_default` can restore 30 reputation points but not the haircut by default.
- **Score effect:** cash collected is halved; NAV reflects the lower cash and the standing change through buyer terms. No forged floor price survives the default.

## Gap

No functional gap. Note the prompt cites `reputation.ts#buyerStanding`, which does not exist — see `standing-persistence.md`.

## Fix direction (prose only)

None required. Optional: expose the current haircut percentage and the outstanding default marker ids in `get_profit_levers`/`get_credit_status` so an agent can anticipate repricing.
