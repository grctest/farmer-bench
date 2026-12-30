# Findings and fixes

Executed on 2026-12-29 against the current tree, fixed seed `--seed 1`. Evidence is `source-verified` (file/symbol + live caller) or `runtime-probed` (seed-1 dispatcher probe).

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| F-01 | High | Delivery window ignores `deliveryYearIndex`: a contract signed after day 240 sets the delivery year to year+1, but settlement only checks `clock.day < contract.deliveryDay`, so it settles immediately in the current year. | `src/farmbench/tools/registry/markets-specialty.ts:1127-1140`; probe P-4 (day 250 → `OK`, 51,000c) | Compare `(clock.yearIndex, clock.day)` against `(contract.deliveryYearIndex, contract.deliveryDay)` and return `DELIVERY_WINDOW_NOT_OPEN` until the due year/day. |
| F-02 | High | `IDENTITY_GATES_FAILED` always returns `enablingTool: "sample_lot"`, which cannot repair any gate; the agent loops. | `markets-specialty.ts:1318-1327`; probe P-3 (`failed: ["approvedSku","cleanout"]`, `enablingTool: "sample_lot"`) | Return a per-gate remediation map (`approvedSku→order_input`, `cleanout→manage_sprayer clean`/`manage_storage prep_bin`, `isolation→record_isolation`, `offType→order_input`, `audit→order_input`) and drop the blanket hint. |
| F-03 | Medium | `record_isolation` writes caller `distanceM` straight into the identity record; the 50 m isolation gate is caller-assertable. | `markets-specialty.ts:737-790`; probe P-5 (`distanceM: 999` → gate met) | Derive isolation from field geometry/neighbour state or require a corroborated survey; reject unknown ids. |
| F-04 | Medium | No read-only way to inspect a signed contract's documents or the current gate state; `sample_lot` mutates state; deadline only appears inside the near-term horizon. | `specialtyMarketToolEntries` (no status tool); `observe-views.ts:7672`; probe after `sign_specialty_contract` (no specialty deadline at day 1) | Add `get_specialty_contract_status` (contract, delivery year/day, filed/missing docs, per-gate state, enabling tools) or extend `get_observation`. |
| F-05 | Medium | Observation `identityPreserved` reads top-level `lot.programmeId`, missing `lot.specialtyIdentity.programmeId` written by `sample_lot`. | `src/farmbench/engine/observe-views.ts:2463-2478`; probe P-7 (slot absent after sampling) | Use `lot.specialtyIdentity?.programmeId ?? lot.programmeId`; include contract id and missing documents. |
| F-06 | Medium | Documented failed-lot price (`failedLotPriceCents`, 40c/bu discount) is dead on the live settle path: failing gates return `IDENTITY_GATES_FAILED`; when no gates apply the helper result is discarded. Only canola feed diversion uses it. | `specialty-contracts.ts:370-395`; `markets-specialty.ts:1270-1330`, `1533-1545`; `failedLotPriceCents` only other caller at `markets-specialty.ts:1284` | Either settle failed lots at `failedLotPriceCents` (downgrade + discount) or correct `lat.md/compliance-trade.md` and the programme `traps` to say failing gates refuse settlement. |
| F-07 | Medium | Settlement response echoes `programmeTerms` from caller `contractKind`, not the bound contract. | `markets-specialty.ts:2006-2012`; probe P-2 (`ip_corn` settlement echoed malting terms, premium 150) | Build `programmeTerms` from the resolved `programmeId` / `contract.programmeId`; keep `contractKind` in `ignoredArgs`. |
| F-08 | Low | `discountCents` is clamped but discarded on the IP branch; docs claim the clamped discount is applied. | `markets-specialty.ts:1480-1545`; probe P-2 (`discountCents: 9999` ignored, payout 51,000) | Apply `appliedDiscount` in the IP settlement or always echo it as ignored and fix the doc. |
| F-09 | Low | `specialtyProgrammeAcceptsCrop` only runs on the flower branch, so `allowedCropIds` for `food_grade_dry_bean` / `fresh_pumpkin` is never enforced. | `markets-specialty.ts:1188-1215`; `specialty-contracts.ts:1150-1160` | Hoist the crop-scope check out of the flower condition for every programme. |
| F-10 | Low | `settle_specialty_contract` settles a lot with no contract and no identity at flat commodity price, acting as a generic outlet. | Probe P-6 (46,000c flat, `ipPremiumCentsPerBu: 0`) | Require a bound contract or persisted programme identity, returning `SPECIALTY_PROGRAMME_REQUIRED` otherwise. |
| F-11 | Low | `SPECIALTY_PROGRAMME_TERMS` is a code constant, not catalog data; the catalog has no programme terms and the audit brief expects catalog terms. | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`; no catalog JSON carries terms; `catalog/data/realism/specialty_contracts.json` only placeholder rules | Move terms to a versioned catalog domain or document the code authority in `lat.md/catalog-domains.md`. |
| F-12 | Low | `fresh_pumpkin`/`ware_potato` premiums are per lb/cwt but the payload key is `premiumCentsPerBu`. | `specialty-contracts.ts` rows vs `markets-specialty.ts` payload | Rename to `premiumCentsPerUnit` with `premiumUnit`. |
| F-13 | Low | No buyer-standing consequence for missed specialty windows/shortfalls, though `ethanol_processor` trap claims it; `SignedSpecialtyContract.status: 'cancelled'` has no writer/cancel tool. | `markets-specialty.ts` has no `buyerStanding` write; probe of `sign`/`settle`; `specialty-contracts.ts:20` | Apply a documented counterparty standing delta or remove the claim; add a cancel tool or delete the dead state. |
| F-14 | Low | `record_isolation` returns `OK` for unknown field/lot ids. | Probe P-5 (`F-NOPE` → `OK`, `isolationMet: true`) | Return `UNKNOWN_FIELD` / `UNKNOWN_LOT` when ids do not resolve. |

## Blocker (not a code finding)

F-15 — A full 365-day fixed-seed dispatcher season was not completed: ~1.72 s/tick × 1,460 ticks ≈ 42 minutes. Verified at the accounting boundary on seed-1 staged states (days 1/100/250) instead.

## Regression coverage required

Each fix should get a positive and a negative seed-1 dispatcher test:

1. late-signed contract (`day 250`) settlement blocked until `deliveryYearIndex` matches;
2. `IDENTITY_GATES_FAILED` per-gate `enablingTool` values;
3. `record_isolation` rejects unknown field and does not satisfy the gate without a state-derived distance;
4. `get_observation` exposes a sampled IP lot (`specialtyIdentity.programmeId`);
5. `settle_specialty_contract` response terms match the bound contract regardless of `contractKind`;
6. `settle_specialty_contract` fails closed without a contract or persisted programme identity.
