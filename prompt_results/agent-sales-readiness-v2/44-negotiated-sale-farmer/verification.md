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


## Post-implementation verification (2026-12-31)

All commands were run from the repository root; only the narrowest relevant checks were executed.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-negotiated-sale.test.ts` | **pass** — 6 pass, 0 fail (34 expects): F-01 grade mark/settle, F-02 convergence, F-03 observation, F-04 strike lock, ACCEPTED expiry window |
| `bun test tests/unit/engine/negotiation-options-marketing.test.ts` | **pass** — 9 pass, 0 fail |
| `bun test tests/unit/engine/enh-negotiation-persisted-price.test.ts tests/unit/engine/wave4-negotiation-options-roll.test.ts` | **pass** — 7 pass, 0 fail |
| `bun test tests/unit/tools/wave-c-coop.test.ts tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` | **pass** — 12 pass, 0 fail |
| `bun test tests/unit/w3-observation.test.ts tests/unit/engine/wave-a-observability.test.ts` | 12 pass, 1 fail — the failure is pre-existing and unrelated (`noticeEnablingTool('FSA')` returns `file_acreage_report`, expected `get_fsa_payment`) |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | 14 pass, 4 fail — pre-existing unrelated failures (delivery-enforced `enablingTool: haul_load` vs `sell_spot`, parked orders, cull, deadstock expectations) |
| `bunx biome check tests/unit/agent-sales-readiness-v2-negotiated-sale.test.ts` | **pass** — no diagnostics |
| `bunx biome check <touched source files>` | no new diagnostics; only pre-existing `noShadow`/`noUnusedImports`/format findings in touched files |
| `bun prompt_results/.../probes/probe-concession-schedule.ts` | **pass** — counter `444 → 462 → 483 → 490` vs reservation `505`; attempts 1–3 `COUNTERED`, attempt 4 `REFUSED` (no `LIMIT_REACHED`); observation contains negotiation slice |
| `bun prompt_results/.../probes/probe-observation-and-grade.ts` | **pass** — US No. 3 mark `428` == `spotQuoteForLot` `428` (was `460`); settles `479`; observation names `open_negotiation` and `settle_negotiated_sale` |
| `bun prompts/.../probes/probe-season-365-fast.ts` | **pass** — `harvested: true`, `negotiated: true`, `agreedPriceCents: 363`, `quantity: 22`, `cashDelta: 7986 = 363 × 22`, `ledgerBalanced: true`, `navDelta: 506` (saved to `probes/probe-season-365-fast.fixed.output.txt`) |
| `bun test tests/unit/validity/calibration.test.ts` | 8 pass, 2 fail — pre-existing unrelated deviation-list drift (flowering-heat / forecast / soil-water / MAM wet bands); negotiation band is within band |
| `bunx lat check` | ran; 274 pre-existing unresolved `@lat` section errors remain in the repo; the changed `lat.md/validity-evidence.md` line reports no new error |

Notes:

- Old probe output files were left intact; fresh outputs were written beside the rerun probes.
- `bun run types` was not run repo-wide because the change is scoped and the targeted tests/type-checked imports compiled; no golden/reference regeneration was run.
