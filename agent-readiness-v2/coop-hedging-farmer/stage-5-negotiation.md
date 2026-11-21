# Stage 5 — Negotiation

**Question:** can the agent open a seeded bargaining session, walk counter rounds, reach an agreed price, turn that agreement into revenue — and can it do so without minting money?

## Intended behavior (design docs)

`lat.md/enterprise-economics.md#Options and negotiation` documents `createNegotiationSession` with a hidden seeded reservation price, `submitNegotiationOffer`, counter quotes and `negotiationAgreedPriceCents`. `lat.md/tool-catalog.md#Info, compliance, and systems` places these in the advanced-systems group. The prompt explicitly asks to check duplicate registrations/shadowing in that file.

## What works now

- `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status` are registered and available; fallback schemas carry `sessionId`, `fairPriceCents`, `subjectKind`, `profileId`, `quantity`, `unit` (P6; `src/farmbench/tools/input-schema-fallbacks.ts:24`).
- Opening works with a catalog profile (`neg-buyer-standard`, `maxRounds:4`, `expiry_days:5`) and stores a seeded reservation price (`src/farmbench/tools/registry/advanced-systems.ts:283-359`; `src/farmbench/engine/negotiation.ts:67-95`, `:149-199`). `get_negotiation_status` redacts the reservation (P6: no `reservationPriceCents` in the response; `advanced-systems.ts:58-78`).
- Acceptance, counters, refusal past `maxRounds` and expiry all work (`negotiation.ts:228-327`; expiry wired in `financial-lifecycle.ts`). P6 reached `ACCEPTED` with `agreedPriceCents: 400`.
- **FIXED since v1 (CH-6): `settle_negotiated_sale` is live** (`advanced-systems.ts:441-551`). P6 settled an accepted `output` session: it consumed the 50-bu lot, posted cash +20,000 at the agreed 400¢, ignored a caller `priceCents: 999999` (`ignoredPriceCents`), marked the session `note:'settled'` and recorded buyer reputation 50→51.
- **CH-11 verified clean:** `advancedSystemsToolEntries` lists each of `get_negotiation_status`, `get_options`, `open_negotiation`, `make_negotiation_offer`, `settle_negotiated_sale`, `open_option`, `settle_option` exactly once (`advanced-systems.ts:1629-1651`); the registry name index throws on duplicates (`src/farmbench/tools/registry.ts`), so no shadowing exists.

## What is broken or missing now

### CH-12 — NEW Critical: the settlement fix mints money from caller-chosen `fairPriceCents`

`open_negotiation` accepts `fairPriceCents` from the caller with no cross-check against a catalog or market price (`advanced-systems.ts:312-319`), and `seededReservationPriceCents` is derived from that caller value (`negotiation.ts:67-95`, `:174-182`). For an `output` session the farmer's offer is accepted when `offer ≤ reservation` (`negotiation.ts:278-291`), and `settle_negotiated_sale` then sells the lot at `negotiationAgreedPriceCents` with no price band (`advanced-systems.ts:469`, `:504-516`). P7 opened with `fairPriceCents:100000`, offered 50,000¢ for a 1-bu corn lot worth 460¢, and settled **+50,000¢ of cash**. This is exactly the caller-price mint that `sign_marketing_contract` and `sell_spot` were hardened against (stage 3); the Wave C settlement fix reintroduced it through negotiation.

### CH-6b — still-open (Low): `fairPriceCents` hidden requirement on every offer

`make_negotiation_offer` defaults `fairPriceCents` to the last counterparty counter, or **0** when none exists (`advanced-systems.ts:385-392`), and rejects `≤ 0` (`:394-400`). The session does not persist the fair price, so the first offer without `fairPriceCents` returns `VALIDATION_ERROR` (P6). The tool description does not mention this.

### CH-7b — still-open (Low): counter quotes use a hardcoded seed

`submitNegotiationOffer` derives counters with `seed:'negotiation'` (`negotiation.ts:302-311`; fallback reservation at `:259-267`) instead of the run seed used at session open (`advanced-systems.ts:325`). The stored reservation (which decides acceptance) uses the real run seed, so the visible counter sequence is not reproducible from the run seed alone.

### Other details

- Profile lookup in `make_negotiation_offer` is by `counterparty_kind` only (`advanced-systems.ts:378-383`), so duplicate kinds would silently pick the first profile.
- `negotiation` is not a `dry_run` domain (`src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`), so rounds cannot be previewed.
- Settlement requires `subjectKind:'output'` and a real lot (`advanced-systems.ts:458-487`); a wage/lease/import negotiation cannot settle, which is correct for this persona.

## Exact fixes

1. **CH-12 (highest priority):** bind the negotiated price to an engine reference. In `open_negotiation`, derive the reservation base from a catalog/market price for `subjectId` (e.g. `marketPrice(state.market, marketCrop(subjectId))` or a catalog price band) rather than caller `fairPriceCents`; treat a caller `fairPriceCents` as advisory and report it in `ignoredArgs` or clamp it to a published band. In `settle_negotiated_sale`, reject `agreedPriceCents` outside `CONTRACT_FEE_BANDS`-documented price bounds or a market-price band (`src/farmbench/engine/calibrated-finance.ts:37`) before calling `sellSpotLot`. Add a regression that a 1-bu lot cannot settle above a small multiple of the engine mark.
2. **CH-6b:** store `fairPriceCents` and the run `seed` on `NegotiationSessionState` at open (`negotiation.ts:183-198`) and have `make_negotiation_offer` use them when the caller omits them.
3. **CH-7b:** pass the stored run seed into `counterQuoteForRound` and the fallback reservation (`negotiation.ts:259`, `:303`) instead of `'negotiation'`.
4. Keep the duplicate-registration throw in `src/farmbench/tools/registry.ts` as the guard; no shadowing fix is needed.
