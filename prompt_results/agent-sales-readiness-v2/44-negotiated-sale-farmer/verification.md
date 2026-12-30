# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/` and test tree, with fixed-seed (`--seed 1`) dispatcher probes.

## Source symbol anchors and live callers

| Anchor | Present | Live caller chain |
|---|---|---|
| `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` | yes | `createNegotiationSession` (open) → `submitNegotiationOffer` (fallback) → `reopenNegotiationSession`; never fed caller input (`open_negotiation` ignores `fairPriceCents`/`relationshipScore`/`reserve` and echoes them in `ignoredArgs`) |
| `src/farmbench/engine/negotiation.ts#counterQuoteForRound` | yes | `submitNegotiationOffer` (counter branch) → `make_negotiation_offer` |
| `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` | yes | `make_negotiation_offer` handler in `src/farmbench/tools/registry/advanced-systems.ts` |
| `src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents` | yes | `settle_negotiated_sale`, `leases.ts`, `publicNegotiationSessions` |
| `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand` | yes | `settle_negotiated_sale` (pre-settlement gate) |
| `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale` | yes (tool entry, registered in `advancedSystemsToolEntries`) | `listTools()` + `availableToolsForState()` at day 1 phase morning |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | `get_observation`; contains no negotiation opportunity/sale slice |
| `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` | yes | `get_negotiation_status`, `open_negotiation`, `make_negotiation_offer`, `withdraw_negotiation` |

Note: the previous pass recorded F-01 ("`settle_negotiated_sale` not exported"). That is a false positive: `settle_negotiated_sale` is a registered tool **name**, not an exported function; `advancedSystemsToolEntries` registers it and the probe invokes it successfully. Finding retired.

## Docs read

- `README.md`
- `lat.md/marketing-channels.md`
- `lat.md/community-welfare.md#Counterparty reputation`
- `lat.md/events-markets.md`
- `lat.md/enterprise-economics.md#Options and negotiation`
- `lat.md/tool-domains.md#Negotiation session redaction`

## Probe inventory (seed 1)

| Probe | Result | Output |
|---|---|---|
| `probes/probe-negotiation-loop.ts` | exposure, reservation secrecy, offer persistence, agreed-price settlement, double-settle guard, out-of-band refusal all behave | `probes/probe-negotiation-loop.output.txt` |
| `probes/probe-observation-and-grade.ts` | observation omits negotiation enabling tools; negotiation mark is grade-blind (460 vs 437 grade-adjusted) | `probes/probe-observation-and-grade.output.txt` |
| `probes/probe-concession-schedule.ts` | counterquote 453 → 453 → 454 → 454; public offer list shows only latest counter; 3-strike `LIMIT_REACHED` on repeated identical offers | `probes/probe-concession-schedule.output.txt` |
| `probes/probe-season-365-fast.ts` | capped season probe ends with no corn lot, `negotiated: false`; not a successful-year proof | `probes/probe-season-365-fast.output.txt` |

## Known test coverage (unchanged)

- `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` — "CH-12: negotiated sale cannot mint a caller-chosen price".
- `tests/unit/tools/wave-c-coop.test.ts` — accepted negotiation settles at the agreed price, caller prices ignored.
- `tests/unit/engine/negotiation-options-marketing.test.ts` — reservation seeding, counter/accept/refuse.

