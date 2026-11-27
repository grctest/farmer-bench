# Recurring florist contract farmer — agentic readiness audit (v2)

Audit of one narrow lens: a recurring florist programme books delivery slots, locks variety identity, charges shortfall, and settles from filed terms while caller marks are ignored. Home life and unrelated tech trees are out of scope.

## Scope and method

- Grounded in `lat.md/compliance-trade#Specialty contracts and identity preservation`, `lat.md/marketing-channels#Specialty contracts`, `lat.md/marketing-channels#Forward contracts and collections`, `lat.md/catalog-domains#Products, markets, and finance`, `lat.md/events-markets#Contracts and futures`, `lat.md/simulation#Phase clock`, `lat.md/validity#Exploits, metamorphic, and counterfactual`, and root `README.md`.
- All cited symbols searched across 601 `src/farmbench/**/*.ts` files with retry. Caller chains are **source-verified**. The `--seed 1` CLI probe was attempted five times and blocked each time by injected `EIO` in CLI command modules; no ledger delta observed and none claimed. One pure-helper runtime probe succeeded for the grade-discount table (florist rates 0/0.08/0.22/0.65), no ledger effect.

## Verdict

**Mechanically ready, evidence-proxy only.** The prompt's suspected "no florist programme" seam is false: `FLORIST_PROGRAMME_ID = 'florist_recurring'` is a real terms row with documents, slots, per-bunch premium and a priced shortfall, and the settlement tool rebuilds identity from state while ignoring caller variety/grade marks. Remaining gaps are an advisory-only fallback-price helper, a published helper (`cleanoutComplete`) with no production caller, and proxy-only season evidence.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Observation exposes programme terms, identity gates and alert state. |
| 2. Programme terms | [stage-2-programme-terms.md](stage-2-programme-terms.md) | Real `florist_recurring` terms row; per-bunch premium and 15c shortfall. |
| 3. Identity and variety | [stage-3-identity-and-variety.md](stage-3-identity-and-variety.md) | `deriveIdentityRecord` rebuilds variety/cleanout from state; caller marks ignored. |
| 4. Delivery slots | [stage-4-delivery-slots.md](stage-4-delivery-slots.md) | Slots and due day bound the contract; `contractPricingType` is a pure helper. |
| 5. Shortfall | [stage-5-shortfall.md](stage-5-shortfall.md) | 15c/bunch shortfall reduces payable cash at settlement. |
| 6. Documents and gates | [stage-6-documents-and-gates.md](stage-6-documents-and-gates.md) | Missing documents/gates return named codes with enabling tools. |
| 7. Tools and caller marks | [stage-7-tools-and-caller-marks.md](stage-7-tools-and-caller-marks.md) | Specialty tools registered; forged identity marks reported ignored. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash path in code; registered lens is an explicit priced proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-06 with exact fixes. |

## Cross-cutting facts

- `FLORIST_PROGRAMME_ID` (`engine/specialty-contracts.ts:543`); terms row at `:932-966` with `unit: 'bunch'`, `deliverySlots: ['morning','afternoon']`, `recurring: true`, `shortfallPenaltyCentsPerUnit: 15`, `allowedCropIds: ['cut_flowers','sunflower_flowers']`.
- `specialtyIdentityGates` (`:1128-1185`) has three production callers: `engine/market-system.ts:1167`, `tools/registry/markets-specialty.ts:703,1181`.
- `deriveIdentityRecord` (`tools/registry/markets-specialty.ts:286-392`) reads persisted lot/field variety (`:336-356`) and cleanliness records (`:297-348`); a caller `variety` argument is never read.
- `contractSettlementCents` (`:169-183`) is called by `markets-specialty.ts:1348`; `identityPreservedSettlementCents` (`:323`) by `:1380`; `specialtyShortfallCents` (`:1034`) by `:1401`.
- `contractFallbackPriceCents` (`engine/market-sale-paths.ts:102`) has exactly one caller — a read-only quote readout at `tools/registry/quotes.ts:382` — so it is advisory-only (F-01).
- Registered lens: `proxyLens(marketLens('62-flower-specialty-contract-farmer', 'florist contract quote (priced proxy)', 580, 300))` at `runner/lifecycle-drivers-environmental.ts:1489-1496`.
