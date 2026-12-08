# Findings and fixes (IP specialty settlement)

Ranked Critical / High / Medium / Low. No Critical or High findings: the core premium loop is live and gated.

## F-25-1 (Medium) Failed-lot discount is unreachable for nearly every programme

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:1163-1233` (reject before pricing), `:1373-1378` (settlement call), `src/farmbench/engine/specialty-contracts.ts:361-380` (`identityPreservedSettlementCents`).
- **Why it matters:** `lat.md/marketing-channels.md:19` and `specialty-contracts.ts` describe a failed lot paying commodity less 40¢/bu. In the only live settlement handler a failed gate returns `IDENTITY_GATES_FAILED` with `settlementCents: 0`, so the failed-lot price is only reachable via the `canola_oil` `diversion:'feed'` outlet (`markets-specialty.ts:1187`). Agents cannot price downside for other programmes.
- **Fix:** either (a) route failed IP lots to a discounted outlet (call `identityPreservedSettlementCents` with `passedSpec:false` and post the failed price, keeping the lot id and a `_downgraded` grade), or (b) narrow the doc to "failed lots are rejected" and keep the canola diversion as the sole discounted path.
- **Re-verified:** `markets-specialty.ts:1163-1233` (IDENTITY_GATES_FAILED before pricing), `:1186-1188` (only `failedLotPriceCents` caller), `:1402` (`ipBaseCents = usesPersistedGates ? ipSettlementCents : amount`, so the `!passedSpec` branch of `identityPreservedSettlementCents` is computed and then discarded whenever gates are absent) (source-verified).
- **Fix assessment:** valid as written. If path (a) is chosen, convert the per-bushel failed price for pounds-denominated oilseed lots exactly as the premium is converted (`:1346-1356`) and keep the lien/severe-moisture/byproduct gates; otherwise the fix mints cash (see NEW-04). Collides with the cross-report "one price authority at sale outlets" rule (`_synthesis/02-cross-report-conflicts.md` §5): do not add a second outlet-specific price derivation.
- **Regression scenarios:** positive — `ip_corn` lot failing off-type settles at `commodity − 40¢/bu` (or docs state rejection); negative — a conforming lot must never be paid the failed price and a caller `priceCentsPerUnit` must still be ignored.

## F-25-2 (Medium) Refuge gate is not required by any programme

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/specialty-contracts.ts:1246-1254` (refuge required only if doc/field present) vs `SPECIALTY_PROGRAMME_TERMS` `:684-1039` (no `refuge_record` document); `REFUGE_REQUIRED_PCT` `:413`.
- **Why it matters:** `refugeComplianceMet` is a published gate but a non-compliant refuge does not block an IP settlement unless the seed lot already carries refuge fields. The 20% refuge rule is effectively advisory for IP sales.
- **Fix:** add `refuge_record` to the `documents` of refuge-requiring programmes (corn/soy IP) so `has('refuge_record')` forces the gate, or explicitly document that refuge is enforced only through input-market seed ordering (`src/farmbench/engine/input-market.ts:382,1305`).
- **Re-verified:** `specialty-contracts.ts:1246-1254` (refuge required only from doc or persisted refuge fields), `SPECIALTY_PROGRAMME_TERMS` `:684-1039` (no `refuge_record` in any row), `REFUGE_REQUIRED_PCT` `:413`; `input-market.ts:1159-1161` (`programmeRequiresRefuge` matches /refuge/i in documents) and `:1250-1330` (`refugeOrderGate`) are consequently dormant too (source-verified).
- **Fix assessment:** needs improvement. Adding the document activates BOTH the sale gate and `refugeOrderGate`, and the sale gate reads refuge acres from the seed lot's persisted identity while `deriveIdentityRecord` (`markets-specialty.ts:307,349-358`) only copies them when the seed lot already carries them. Without a writer that stamps refuge acres at `order_input`, adding the doc would make every corn/soy settlement fail closed. Improved fix: add `refuge_record` together with an `order_input` attestation that persists `refugeAcres`/`refugeTotalAcres` onto the seed-lot identity, and a test that a compliant lot settles. Regression scenarios: positive - corn IP lot with 25% refuge settles, short-refuge lot refused with REFUGE_SHORTFALL; negative - programmes without refuge docs are unchanged and canola/sunflower settlements are unaffected.
- **Regression scenarios:** positive — a corn IP lot with <20% refuge is refused; negative — a lot with a compliant refuge settles unchanged.

## F-25-3 (Medium) No identity-gate/sample status in observation

- **Evidence class:** source-verified (absence).
- **Where:** `src/farmbench/engine/observe-views.ts:1226-1243`, `src/farmbench/engine/observe-alerts.ts:554-571`.
- **Why it matters:** before sale the agent sees deadline and counterparty, but not which identity gate is failing or the last sample result. It must probe `sample_lot`/`get_specialty_terms` blind, which is material friction in a 365-day run.
- **Fix:** add a `specialtyContracts` slice to the sales observation listing per-contract `programmeId`, `deliveryDay`, `documentsFiled`/`missing`, and last `specialtyIdentityGates` result with `enablingTool: 'sample_lot'`.
- **Re-verified:** no gate/sample field anywhere in the credentials slice (`observe-views.ts:1139-1155`) or the deadline alert (`observe-alerts.ts:554-571`); the cited `observe-views.ts:1226-1243` range is now the buyer-standing block of the same slice (source-verified, absence).
- **Fix assessment:** valid as written. Related defect NEW-01: the existing `identityPreserved` observation list reads a field no writer sets, so it is empty for programme lots today; fix both together. Regression scenarios as written.
- **Regression scenarios:** positive — a contract with a missing cleanout shows `cleanout:false` and `enablingTool: 'sample_lot'`; negative — a fully conforming contract shows `allMet:true` and no alert.

## F-25-4 (Low) `specialtyContractDeadlines` has no live caller

- **Evidence class:** source-verified.
- **Where:** exported at `src/farmbench/tools/registry/markets-specialty.ts:102-126`; `observe-alerts.ts:554-571` re-implements the same loop over `signedSpecialtyContractsFor` directly.
- **Why it matters:** a published helper with no caller is drift and can silently diverge from the observation the agent actually sees.
- **Fix:** have `namedDeadlines` call `specialtyContractDeadlines(state)` (or delete the helper).
- **Re-verified:** `specialtyContractDeadlines` is still defined at `markets-specialty.ts:102-126` and has no caller outside that file (repo-wide grep: one match, the definition); `observe-alerts.ts:554-571` still re-implements the loop (source-verified).
- **Fix assessment:** valid as written; a pure refactor with no cross-report collision.
- **Regression scenarios:** positive — deadline ids and `enablingTool` match between helper and observation; negative — no duplicate `specialty_delivery` entries.

## F-25-5 (Low) `sample_lot` persistence is largely bypassed by settlement re-derivation

- **Evidence class:** source-verified.
- **Where:** `markets-specialty.ts:674-691` persists the full identity; settlement calls `deriveIdentityRecord` again (`:1146-1149`) and only reads persisted `isolationDistanceM`/refuge/variety, while off-type and cleanout are recomputed from seed purity and hygiene.
- **Why it matters:** the agent may believe a successful sample "locked in" evidence, but later state changes (e.g. a seed lot swap or unlogged cleanout) change the gates. This is defensible fail-closed behaviour but is not disclosed.
- **Fix:** document that `sample_lot` is a read/preview and settlement re-derives; or have settlement compare persisted sample vs derived and emit `SAMPLE_STALE` when they differ.
- **Re-verified:** `markets-specialty.ts:674-691` persists the whole identity on lot and field; settlement derives again at `:1146-1149` and reads only persisted isolation (`:299-301`), refuge (`:307,349-358`) and variety (`:310-312`) - off-type from seed purity (`:306,346-348`) and cleanout from hygiene (`:268-320`) are recomputed (source-verified).
- **Fix assessment:** valid as written. Note the persisted identity is what NEW-02 keys on, so a `SAMPLE_STALE` signal should accompany any change to the persistence semantics. Regression scenarios as written.
- **Regression scenarios:** positive — a changed cleanout after sampling yields `SAMPLE_STALE`; negative — an unchanged lot settles at the sampled gates.

## New findings (enhancement pass)

## NEW-01 (Medium) Identity-preserved observation reads a field no writer sets

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:1139-1155` reads `(lot as { programmeId?: string }).programmeId`; the only programme writer is `sample_lot`/settlement, which persists `lot.specialtyIdentity.programmeId` (`src/farmbench/tools/registry/markets-specialty.ts:167,677`), and no code sets a top-level `lot.programmeId` (repo-wide grep: only the scripted runner test fixture at `src/farmbench/runner/scripted.ts:1164`).
- **Why it matters:** the single IP row the agent can see before sale is empty for every real programme lot; only `grade === 'malting'` lots appear. The premium shown is also computed from the same unset field, so it is always 0 for non-malting lots. This extends F-25-3: the observation surface is not merely missing gates, its one IP listing is wired to a dead field.
- **Fix:** read `lot.specialtyIdentity?.programmeId` (and `field.specialtyIdentity?.programmeId`) and show the last persisted gate result; add a regression test seeding a sampled lot and asserting it appears with its programme and premium.
- **Regression scenarios:** positive — a sampled `ip_corn` lot appears with `programmeId: 'ip_corn'` and its 50 c/bu premium; negative — an unsampled commodity lot does not appear and a malting-grade lot still appears as `malting_barley`.

## NEW-02 (Medium) A failed sample permanently blocks the lot at the Night limit outlet

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/market-system.ts:1447-1474` (`limitOrderFillHandling`) blocks any lot whose persisted `specialtyIdentity.programmeId` has gates not all met, with `IDENTITY_GATES_FAILED`; `sample_lot` persists that identity unconditionally, including failing gates (`markets-specialty.ts:674-680`). The daytime spot path does not apply this block (repo-wide grep for `specialtyIdentity?.programmeId`: only `markets-specialty.ts` and `market-system.ts`).
- **Why it matters:** `sample_lot` is advertised as a sample/preview, but a failed sample turns an ordinary commodity lot into one that cannot be sold at Night limit fills - the fail-closed rule is applied at a non-specialty outlet and only there. The identity (and therefore the block) persists across years until a later sample passes, and there is no tool to clear it.
- **Fix:** scope the identity block to specialty settlement (and, if desired, to the specialty outlet's own gates), or apply one documented policy at every outlet; expose a `clear_specialty_identity`/re-sample path and include the block in the observation so it is not hidden.
- **Regression scenarios:** positive — a lot sampled for `ip_corn` with a short cleanout settles at the canola/commodity limit price without IDENTITY_GATES_FAILED, or is blocked at every outlet consistently; negative — a lot that claims a programme and passes gates still settles its premium and a lien/held lot is still refused by the existing gates.

## NEW-03 (Low) `discountCents` is silently ignored whenever persisted gates exist

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:1334-1345` applies the clamped caller discount to `amount`, but `:1402` replaces `amount` with `ipSettlementCents` when `usesPersistedGates`, and `ipSettlementCents` (`:1373-1378`) never receives the discount. `ignoredArgs` reports `discountCents` only when the value was clamped (`:1339-1340`).
- **Why it matters:** an agent that passes an in-cap discount on a contracted settlement believes it reduced the price, but it did not - a trust-boundary defect of the `ignoredArgs` family (RC3). Only the malting path re-applies its own discount (`:1525-1543`).
- **Fix:** apply `appliedDiscount` inside the IP path (or drop it from `amount` and always echo `discountCents` in `ignoredArgs` when it did not change payable). Regression: positive - a 20 c/bu discount reduces the payable by exactly 20 x quantity; negative - a discount above the 40 c/bu cap is clamped and echoed.

## NEW-04 (Low, conditional) Canola feed diversion prices pounds as bushels

- **Evidence class:** source-verified (arithmetic); reachability runtime not re-probed.
- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:1186-1188` computes `diversionCents = Math.round(quantity * failedLotPriceCents(commodityPriceCents))` where `failedLotPriceCents` returns cents per bushel. The same handler converts the IP premium for pounds-denominated oilseed lots two lines below (`:1346-1356`, `/(oilseedLbPerBu ?? 1)`), and the spot path documents that oilseed pounds lots exist and must be converted on the catalog test weight (`markets-tool-sell-spot.ts:466-481`).
- **Why it matters:** for a pounds-denominated canola lot (unit `lb`, catalog oilseed profile), the diversion pays `lb x cents/bu` instead of `(lb / lb-per-bu) x cents/bu` - an overpayment of roughly the test weight (about 50x) whenever such a lot exists. For bushel lots the arithmetic is correct. Whether a canola lot is ever pounds-denominated is not settled by source alone.
- **Fix:** convert `quantity` to bushel-equivalent with `oilseedLbPerBushel(lot.productId)` before applying the per-bushel failed price, exactly as the premium does.
- **Regression scenarios:** positive — a 1,000 lb canola lot diverts for `(1000 / lbPerBu) x (commodity - 40)` cents; negative — a bushel canola lot diverts for the unchanged `quantity x (commodity - 40)` and a passing lot never reaches the diversion.

## Enhancement pass summary

| ID | Original severity | Disposition | Notes |
|---|---|---|---|
| F-25-1 | Medium | Confirmed | Same symbols; failed-lot branch also discarded at `:1402` |
| F-25-2 | Medium | Confirmed | Refuge machinery dormant in both sale and input-market gates |
| F-25-3 | Medium | Confirmed | Absence re-checked at `observe-views.ts:1139-1155`, `observe-alerts.ts:554-571` |
| F-25-4 | Low | Confirmed | `specialtyContractDeadlines` still has no caller |
| F-25-5 | Low | Confirmed | Persisted vs re-derived evidence split unchanged |
| NEW-01 | Medium | New | IP observation reads an unset field |
| NEW-02 | Medium | New | Failed sample blocks the Night limit outlet only |
| NEW-03 | Low | New | In-cap `discountCents` silently ignored on gated settlement |
| NEW-04 | Low | New (conditional) | Pounds x per-bushel price in canola feed diversion |

Counts: confirmed 5 / corrected 0 / invalidated 0 / superseded 0 / needs-runtime 0; new 4.

