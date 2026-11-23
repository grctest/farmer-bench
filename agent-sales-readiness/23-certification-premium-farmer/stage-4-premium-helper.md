# Stage 4 — Premium helper

The prompt's suspected seam is `certificationPremiumPct`: is it advisory while the application mutates status without ever reaching the sale? Source tracing gives a split answer. The exported helper really is test-only, but the *premium value* is live: `resolveCertificationSale().premiumPct` is assigned at every sale site and multiplied into the cash price. The helper is a misleading planning surface, not the settlement path.

## What works

- `certificationPremiumPct` (`src/farmbench/engine/certifications.ts:165-181`) correctly returns the highest `premium_pct` among active, crop-covering certificates (9 for `organic_transitional`, 12 for `local_csa`, 18 for `organic` if it were reachable). Its internals (`activeCertifications`, `certificationCoversCrop`) are live and reused by the resolver.
- The live premium is produced by `resolveCertificationSale` (`src/farmbench/engine/certifications.ts:425-496`): it filters active certifications by crop, pays the max premium only when `certificationRecordsComplete` passes (`:462-464`), zeroes it on a caught fraud (`:491`), and suspends the claim (`:479-487`).
- The helper is re-exported on the public surface (`src/farmbench/public/engine.ts:361`, `src/farmbench/public/engine-finance.ts:14`), so a human analyst can compute the nominal best rate for a crop/clock.
- Two unit tests assert the helper's value (`tests/unit/engine/markets-certification-contracts.test.ts:157-164`; `tests/unit/engine/labour-verification-apiary.test.ts:774-801`) and one asserts the resolver zeroes it after a failed inspection (`:802-812`). [[lat.md/compliance-trade#Certifications]]

## What is broken or missing for an AI agent

- **No production caller.** Caller trace for `certificationPremiumPct(`: only its own definition (`certifications.ts:165`), `tests/unit/engine/markets-certification-contracts.test.ts:158`, and `tests/unit/engine/labour-verification-apiary.test.ts:775,795`. The similarly named local variables in the sale paths are assigned from `certificationOutcome.premiumPct` (`src/farmbench/tools/registry/markets.ts:326`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:360`) — they are not calls to the exported helper.
- **It ignores records and audit.** The helper pays `definition.premium_pct` for any active certificate (`certifications.ts:172-180`) even when `certificationRecordsComplete` is false; the live resolver returns 0 on a caught fraud (`:491`). An agent planning margin from the public helper would overstate revenue exactly in the greenwashing case the persona is meant to avoid.
- It is not exposed as a tool, so an agent cannot call it through the dispatcher at all; only a human/plugin using the public engine API can.
- No test asserts that an actual `sell_spot` call changes `finance.cashCents` by the premium amount; the premium-to-cash chain is source-verified but not regression-pinned (stage 8).

## How to fix

- Either wire the helper into `resolveCertificationSale` as the single rate source (and add the audit/records gate there) or delete it from the public barrels to avoid two competing premium APIs.
- If retained, make it audit-aware by delegating to `resolveCertificationSale`-style completeness checks, and rename the sale-path locals (e.g. `settledPremiumPct`) so caller traces are unambiguous.
- Add a dispatcher-level test: enroll `organic_transitional`, file 2 records, sell a graded lot through `sell_spot`, and assert `effectivePriceCentsPerUnit ≈ spot × 1.09` and a matching `cashCents` delta; repeat with a failed inspection and assert no premium and a `suspended` application.

## Evidence

Source-verified caller trace across `src/` and `tests/`: `src/farmbench/engine/certifications.ts:165-181,425-496`; `src/farmbench/tools/registry/markets.ts:315-326`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:350-360`; `src/farmbench/public/engine.ts:361`; `src/farmbench/public/engine-finance.ts:14`; `tests/unit/engine/markets-certification-contracts.test.ts:157-164`; `tests/unit/engine/labour-verification-apiary.test.ts:774-812`. Fixed-seed probe unavailable (canonical JSON `TypeError`, see folder README).
