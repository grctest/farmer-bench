# Findings and fixes

Ranked by severity. Each finding was re-derived from current source; prior
finding IDs are preserved where they still describe the same defect.
Evidence classes: all findings are **source-verified** (no runtime probe was run).

## F111-01 - Medium - Second-opinion recovery is limited to two specialist pairs and can clear for free - OPEN (narrowed)

- **Where:** `src/farmbench/engine/consultation.ts#resolveSecondOpinion`
  (gate at lines 1019-1028; single-source fallback at 1070-1092).
- **What:** the target gate admits only `agronomist/crop` and
  `nutritionist/nutrition`. A vet/health, lawyer/contract, accountant/finance or
  union-rep/labour reply that returns `seek_second_opinion` cannot be resolved.
  When `secondId` is omitted, clearance comes from a seeded `extension_bulletin`
  draw - not from a second paid reply - so a conflict hold can be cleared
  without paying a second specialist.
- **Fix:** widen the eligibility predicate to every specialist/topic pair with
  a resolved reply and require a persisted second paid reply id (or explicitly
  publish the bulletin fallback as a free non-paid path and gate it behind a
  separate, honest result field). Exact symbol: `resolveSecondOpinion`.
- **Positive regression:** two paid agronomist/crop replies, both actionable
  with confidence >= 0.6, resolved with `secondId` -> `cleared: true`,
  `reconciled: true`, `sourceIds` contains both ids, confidence is the minimum
  of the two.
- **Negative regression:** a vet/health reply with `seek_second_opinion` ->
  currently `PRECONDITION_FAILED`; after the fix it should reconcile with a
  second vet reply. A caller passing a preferred answer must still be ignored:
  only ids are accepted, and a second reply with a different topic is refused.

## F111-04 - Medium - Contract-review block is not enforced on every sale outlet

- **Where:** `src/farmbench/engine/consultation.ts#contractReviewBlock` called
  at `src/farmbench/tools/registry/markets.ts:180`, `:763`, `:1003` and
  `src/farmbench/tools/registry/market-channels.ts:501`; absent from
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot`) and
  `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`).
- **What:** a lawyer reply with a `blocked` verdict or an expired review holds
  `sell_direct`, `sell_forage`, `sell_product` and the finished-good lot sale,
  but the same lot can still be sold through `sell_spot` or settled at the
  elevator. The gate is therefore bypassable by choosing an outlet.
- **Fix:** call `contractReviewBlock` in the `sell_spot` and `settle_elevator`
  handlers (or in the shared `market-sale-paths` gate) and return its
  `enablingTool` with the rejection.
- **Positive regression:** blocked contract review -> `sell_spot` returns
  `CONTRACT_REVIEW_REQUIRED` with `enablingTool: manage_consultation`, and no
  cash or inventory moves.
- **Negative regression:** no contract consult -> `sell_spot` behavior is
  byte-identical to today; a `clear` review does not block.

## F111-02 - Low - `request_consultation` alias is exported in schemas but absent from `providerVisibleTools()` - LARGELY RESOLVED

- **Where:** `src/farmbench/tools/registry/consultation.ts#consultationAliasToolEntries`
  is appended in `src/farmbench/tools/registry.ts#exportToolSchemas` (line 1066)
  and redirected by `findTool` (line 904); `providerVisibleTools()` (lines
  986-988) still returns only `nonPlaceholderTools()`.
- **What:** an agent that receives exported schemas can call
  `request_consultation`, and dispatch resolves it. But validity evidence that
  enumerates `providerVisibleTools()` does not list the alias, so the declared
  tool set and the exposed schema set disagree.
- **Fix:** append `consultationAliasToolEntries` (or their names) in
  `providerVisibleTools()` so both views agree, or document that
  `exportToolSchemas` is the provider surface.
- **Positive regression:** the alias appears in both `providerVisibleTools()`
  and `exportToolSchemas()`, and `request_consultation` books one consult with
  no second ledger path.
- **Negative regression:** the alias must not create a second registry entry
  (exactly one `manage_consultation` canonical entry) and must not bypass the
  request validation.

## F111-03 - Low - Specialist standing is published for nutritionist/agronomist but discounts only the vet fee

- **Where:** `src/farmbench/engine/consultation.ts#requestConsultation:400-411`
  (`specialistId === 'vet' ? reputationServiceFeeMultiplier(...) : 1`);
  `nutritionistConsultStanding` and `cropConsultantStanding` publish price
  multipliers at lines 1540-1567.
- **What:** the status readout shows a standing price multiplier for three
  specialists, but only the vet's multiplier reaches the charged fee. The
  published nutritionist/agronomist multiplier is not applied to cash.
- **Fix:** apply `reputationServiceFeeMultiplier` per specialist
  (`COUNTERPARTY.nutritionist`, `COUNTERPARTY.agronomist`) in
  `requestConsultation`, and keep `assertConsultationState`'s fee check in sync
  (it currently requires the exact catalog fee for non-vet specialists).
- **Positive regression:** high nutritionist standing -> fee < 12,000c and the
  posted ledger amount matches the reply `costCents`; invariant passes.
- **Negative regression:** neutral standing (50) -> fee equals the catalog fee;
  forged fee arguments remain impossible (no fee field in the schema).

## F111-05 - Low - Adjacent wage paths bypass the union-advice gate

- **Where:** `src/farmbench/tools/registry/labor.ts:316` (`hire_worker`) and
  `:1621-1632` (`resolve_night_emergency`).
- **What:** `pay_payroll` is gated, but hiring (which sets `hourlyWageCents`)
  and night-emergency overtime (which accepts a caller `wageCentsPerHour`) are
  not. `resolve_night_emergency`'s wage is a caller-chosen positive integer,
  bounded only by validation.
- **Fix:** call `unionRepLabourBlock` before the wage-bearing branches of both
  handlers, and derive the emergency overtime rate from the worker roster or a
  published band instead of the caller.
- **Positive regression:** stale union advice -> `hire_worker` and
  `resolve_night_emergency` return `ADVICE_EXPIRED` with `manage_consultation`
  as the enabling tool.
- **Negative regression:** no union consult -> both paths behave as today; a
  fresh, actionable union reply does not block either path.

## Resolved since the prior audit (for the record)

- Single consultation registry entry with action/alias schemas - verified at
  `consultationToolEntries` (one `manage_consultation` entry plus the
  union-rep entry and the alias).
- `contractReviewBlock`/`unionRepLabourBlock` consumed in live sale/payroll
  handlers - verified (with the outlet gap in F111-04).
- Caller-forged fee/reply rejected - verified (no fee/reply arguments; reply
  written only by Night).
- Per-specialist caps and brief grading live - verified
  (`MAX_CONSULTS_PER_SPECIALIST`, `briefQuality`).
