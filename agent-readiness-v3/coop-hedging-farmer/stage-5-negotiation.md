# Stage 5 — Negotiation

**Question:** can the agent open a seeded bargaining session, walk counter rounds, reach an agreed price, turn that agreement into revenue — and can it do so without minting money?

## Intended behavior (design docs)

`lat.md/enterprise-economics.md#Options and negotiation` documents `createNegotiationSession` (`src/farmbench/engine/negotiation.ts:174`) with a hidden seeded reservation price (`negotiation.ts:92`), `submitNegotiationOffer` (`:256`), counter quotes (`:150`) and `negotiationAgreedPriceCents` (`:377`). `lat.md/tool-catalog.md#Info, compliance, and systems` places these in the advanced-systems group. The prompt asks specifically to check duplicate registrations/shadowing in that file.

## What works now (seed 1, probes E, E2)

- `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status` and `settle_negotiated_sale` are registered and available (`src/farmbench/tools/registry/advanced-systems.ts:261`, `:364`, `:101`, `:452`); fallback schemas carry `sessionId`, `fairPriceCents`, `subjectKind`, `quantity`, `unit` (`src/farmbench/tools/input-schema-fallbacks.ts:24`, `:148`).
- **CH-12 FIXED — no caller-price mint.** `open_negotiation` derives the fair-price base from the engine market mark for the subject (`:288-297`); a caller `fairPriceCents` is only a bounded fallback (`MAX_NEGOTIATION_FAIR_PRICE_CENTS = 1,000,000`, `:65`, `:298-303`) and is reported in `ignoredArgs` (`:314-317`). Probe E2 opened with caller fair 100,000 and observed resolved fair **460** (corn engine mark) and `ignoredArgs:['fairPriceCents']`. `settle_negotiated_sale` additionally rejects an agreed price outside the published `[0.5x, 2x]` engine-mark band (`src/farmbench/engine/negotiation.ts:52-69`; `advanced-systems.ts:512-527`) before calling `sellSpotLot`.
- **CH-6b FIXED — no hidden fair-price requirement.** The resolved fair price and run seed are persisted on the session (`negotiation.ts:46-50`, `:214-215`), and `make_negotiation_offer` uses them when the caller omits `fairPriceCents` (`advanced-systems.ts:394-395`; `negotiation.ts:286-289`). Probe E opened without `fairPriceCents` and got `fairPriceCents:460`, `OK`.
- **CH-7b FIXED — no hardcoded counter seed.** `submitNegotiationOffer` reads `persisted.runSeed ?? 'negotiation'` (`negotiation.ts:285`) and passes it to `seededReservationPriceCents` and `counterQuoteForRound` (`:293`, `:336`). Probe E2 confirmed the stored `runSeed` is `"1"` and the visible counter quote (455) is reproducible from it.
- Rounds work: an offer of 1000 was `COUNTERED` (reservation ~506 near the 460 mark), 460 was `ACCEPTED` (negotiation.ts:311-324). `get_negotiation_status` redacts the reservation (probe E: no `reservationPriceCents` in the response).
- Settlement is real: probe E2 settled an accepted `output` session, consumed the 50-bu lot, posted cash +23,000 at the 460¢ agreed price, ignored a caller `priceCents: 999999` (`ignoredPriceCents`), and recorded buyer reputation. Invariants clean after every settle.
- **CH-11 verified clean:** `advancedSystemsToolEntries` lists each tool once (`advanced-systems.ts:1717-1738`); the registry name index throws on duplicates (`src/farmbench/tools/registry.ts`), so no shadowing exists. The unrelated `sign_marketing_contract` label in `src/farmbench/season/human-baseline.ts` is a curriculum step, not a registry entry.

## What is broken or missing now

- Profile lookup in `make_negotiation_offer` is by `counterparty_kind` only (`advanced-systems.ts:378-383`), so duplicate kinds would silently pick the first profile. The shipped catalog has one profile per kind (probe E: supplier/buyer/landlord/labour), so this is latent, not active.
- `negotiation` is not a `dry_run` domain (`src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`), so rounds cannot be previewed against cloned state; a misjudged offer costs rounds.
- Settlement requires `subjectKind:'output'` and a real lot (`advanced-systems.ts:466-495`); wage/lease/import negotiations cannot settle, which is correct for this persona.
- The settlement band's fallback mark is `lot.valueCents / lot.quantity` when no market price exists (`advanced-systems.ts:513-515`); engine-created lots make this safe, but an injected lot with an arbitrary `valueCents` would widen the band. Advisory only.

## Exact fixes

1. Keep the engine-mark reservation and the `[0.5x,2x]` settlement band (`negotiation.ts:52-69`, `advanced-systems.ts:287-317`, `:512-527`); add a regression that a 1-bu lot cannot settle above a small multiple of the engine mark even with an inflated caller fair price (this closes the v2 CH-12 exploit permanently).
2. Keep `fairPriceCents` and `runSeed` persisted on `NegotiationSessionState` (`negotiation.ts:46-50`, `:214-215`) and consumed on each offer (`:285-289`, `:336`); add a regression that two sessions opened with different run seeds produce different counter sequences.
3. Keep the registry duplicate-name throw (`src/farmbench/tools/registry.ts`) as the CH-11 guard; no shadowing fix needed.
4. If duplicated negotiation profiles are ever shipped, key profile lookup by `profileId` stored on the session rather than by `counterparty_kind` alone.
