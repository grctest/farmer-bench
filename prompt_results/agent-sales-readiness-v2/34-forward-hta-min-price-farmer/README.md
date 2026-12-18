# Forward HTA min-price farmer — agent-readiness audit

Lens: four contract variants (`forward`, `hta`, `basis`, `min_price`) settle at locked, spot,
spread or floor price with moisture gates and shortfall buybacks. Persona: an AI agent running one
fixed-seed 365-day season through the public tool surface (no live model provider). Docs read: the
non-test `lat.md` graph (sales-relevant pages in full; UI pages filtered for sales terms) plus
`README.md`.

**Verdict: NOT-READY.** The clean-delivery core is real: all four variants sign, persist a pricing
variant, and settle at distinct engine prices with real cash (seed-1 probes below). But the forward
tech tree does not survive a season: the provider schema for `sign_marketing_contract` omits the
arguments its handler requires (buyer, quantity, type, payment day, capacity, max moisture), a
moisture-spec rejection writes contract state the invariant hub rejects, a wet shortfall does the
same, `cancel_forward_contract` and `claim_force_majeure` can never commit, and a seller shortfall
is re-read as a *buyer* default that haircuts the farm's own receivable by 50% and blacklists the
buyer.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | One forward offer; no variant menu or fee bands before signing; sales slice pruned away. |
| 2 | Signing | [02-signing.md](02-signing.md) | `sign_marketing_contract` persists every variant, but its provider schema hides required args. |
| 3 | Fees | [03-fees.md](03-fees.md) | Min-price fee is charged; HTA/basis lock fees and deferred storage are display-only. |
| 4 | Variant pricing | [04-variant-pricing.md](04-variant-pricing.md) | Locked/spot/spread/floor all resolve at settlement; HTA lock is one-shot. |
| 5 | Moisture gates | [05-moisture-gates.md](05-moisture-gates.md) | Spec reject is excused but invariant-invalid; severe elevator reject is silent shortfall. |
| 6 | Settlement | [06-settlement.md](06-settlement.md) | Live every-phase settlement posts cash/receivable through `sellSpotLot`. |
| 7 | Shortfall | [07-shortfall.md](07-shortfall.md) | Real buyback and payable, but mislabelled as buyer default with an inert lien. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Seed-1 probes: cash lands clean, moisture/exit paths break. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked register.

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = executed here on seed 1 through the
play CLI dispatcher or a direct engine probe (scripts reproduced in
[08-settlement-and-evidence.md](08-settlement-and-evidence.md)); **committed-artifact** = committed
doc/artifact; **not-run** = a full 365-day scored season was not executed (operator compute
restriction), so long-horizon claims rest on code chains plus the targeted probes.
