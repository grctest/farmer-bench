# Verification

Static verification on 2026-12-28 against the current `src/farmbench/` source and
the non-test `lat.md/` design surface. No runtime probe was run and no test suite
or live provider was invoked.

## Reviewed design baseline

- Read the root `README.md` and `CHANGELOG.md`.
- Read all 59 non-test Markdown files directly under `lat.md/` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), with focused source tracing for:
  - `lat.md/enterprise-economics.md#Options and negotiation`
  - `lat.md/tool-domains.md#Negotiation session redaction`
  - `lat.md/land-water.md#Leases`
  - `lat.md/marketing-channels.md#Direct channels`
  - `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
  - `lat.md/simulation.md`, `lat.md/scoring.md`, `lat.md/finance-night.md`
- No `plans/` or `deferred/` material was used to establish current status.

## Source anchor checks

| Anchor | File | Exported | Current-source result |
|---|---|---:|---|
| `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` | yes | yes | exists; consumed by `make_negotiation_offer` and tests |
| `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` | yes | yes | exists; called from open, submit, reopen, counterquote |
| `src/farmbench/engine/negotiation.ts#negotiationRelationshipFactor` | yes | yes | exists; called from open, submit, reservation, counterquote, reopen |
| `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries` | yes | yes | exists as filtered view; registered through `advancedSystemsToolEntries` |
| `src/farmbench/tools/registry/advanced-systems.ts#catalogSubjectMarkCents` | yes | no (file-local) | has `subjectKind === 'lease'` branch (prior NEG-01 resolved) |
| `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale` | yes | no (entry) | exists; invokes `sellSpotLot` directly |
| `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease` | yes | no (entry) | exists; consumes total as per-acre rent, no expiry check |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | exists; includes lease-rent obligation fold |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | exists (85); relationship standing read path exists |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | exists; not on the negotiation path |

## Public surface verified from `TOOL_REGISTRY`

`TOOL_REGISTRY` is assembled in `src/farmbench/tools/registry.ts` from the
ordered domain arrays, then filtered by `providerVisibleTools`,
`availableToolsForState`, and `exportToolSchemas`. None of the negotiation tools
is a placeholder or has a shadow duplicate.

| Tool | Domain / order / phase | Relevant accepted arguments | Availability |
|---|---|---|---|
| `get_negotiation_status` | negotiation / 109 / `*`, read-only | `sessionId` (optional), common filters | admitted; no state predicate |
| `open_negotiation` | negotiation / 119 / `*` | `profileId`, `counterpartyKind`, `counterpartyId`, `subjectKind`, `subjectId`, `sessionId`, `fairPriceCents`, `relationshipScore`, `reserve`; schema also admits the standard fallback surface and reports caller price/score/reserve as ignored for the engine fields | admitted; no state predicate |
| `make_negotiation_offer` | negotiation / 120 / `*` | `sessionId`, `priceCents`, `quantity`, `unit`; fallback surface | admitted; no state predicate |
| `settle_negotiated_sale` | negotiation / 120.5 / `*` | `sessionId`, `lotId`, `quantity`, `priceCents` (echoed as ignored); fallback surface | admitted; no state predicate |
| `withdraw_negotiation` | negotiation / 120.2 / `M/A/E` | `sessionId` / `session_id` | admitted; no state predicate |
| `settle_negotiated_lease` | leases / 28.5 / `M/A/E` | `sessionId`; generated fallback also includes `leaseId`, `parcelId`, `managerId` aliases | admitted; no state predicate |
| `reopen_negotiation` | leases / 28.6 / `M/A/E` | `sessionId` / `session_id` | admitted; no state predicate |

The registry validates the accepted surface through
`normalizeToolArgKeys`, `validateToolArgs`, and the dispatcher's
`invokeToolCore` path. Hand-written schemas are closed with
`additionalProperties: false`; generated schemas are narrowed or use the broad
domain validation schema according to the registry rules.

## State and settlement anchors

| Concern | Current-source path | Evidence class |
|---|---|---|
| Session creation and seeded reservation | `src/farmbench/engine/negotiation.ts#createNegotiationSession` → `seededReservationPriceCents` | source-verified |
| Hidden-price redaction | `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` maps sessions and omits `reservationPriceCents`, `runSeed`, and raw persisted fair-price fields; it exposes `markCents` and `acceptedBand` | source-verified |
| Counterquote | `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` → `counterQuoteForRound` / `negotiationAcceptancePriceCents` | source-verified |
| Relationship memory | `submitNegotiationOffer` persists `relationshipScore + 2` after a countered round; `open_negotiation` reads buyer standing or landlord reputation | source-verified |
| Crop-sale settlement | `settle_negotiated_sale` → `sellSpotLot` → `postLedgerEntry` → `recordBuyerSale`; `note: 'settled'` prevents replay | source-verified |
| Lease settlement | `settle_negotiated_lease` → `createLeaseAgreement`; later `leaseRentNight` posts rent on days 1 and 215 | source-verified |
| Night expiry | `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` calls `expireNegotiationSessions`; `finance-system.ts` calls `financialLifecyclesNight` | source-verified |
| Deadline observation | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` pushes `get_negotiation_status` for open sessions only | source-verified |
| NAV liability | `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` contributes `remainingContractedLeaseRentCents` to obligations; its paid inference is clock-based | source-verified |

## Prior finding re-checks

| Prior item | Current result | Evidence |
|---|---|---|
| NEG-01: lease negotiation cannot be opened | **Resolved** | `advanced-systems.ts:165-174` has the lease branch; `open_negotiation` accepts `subjectKind: 'lease'` and creates a session |
| NEG-02: accepted sessions never go stale before settlement | **Partially resolved** | `settle_negotiated_sale` checks expiry; `advanceFinancialLifecycles` sweeps sessions; `settle_negotiated_lease` does not check expiry and remains open |
| Reservation redaction centralized | **Resolved** | `publicNegotiationSessions` is the single projection and no reservation field is returned |
| Night expiry sweep wired | **Present** | `financial-lifecycle.ts:214-242`; called by `finance-system.ts:158` → `financial-lifecycles-night.ts:30-38` |
| Caller-forged fair price/standing/price/reserve ignored | **Present for engine-backed open/offer paths** | `open_negotiation` ignores `fairPriceCents`/`relationshipScore`/`reserve`; `make_negotiation_offer` ignores caller fair price and uses the persisted session fair price |

## Arithmetic checks (source-derived)

1. **Lease unit mismatch.** `catalogSubjectMarkCents` for `subjectKind === 'lease'`
   returns `parcel.acres * catalogLeaseRentPerAcreCents(...)`. For
   `home_place_40` (40 acres, `22,500` cents/acre) that is `900,000` cents. The
   settlement path clamps `900,000` as a per-acre number to `33,000` and then
   `createLeaseAgreement` multiplies by `40`, yielding `1,320,000` cents annual
   rent. This is source arithmetic, not a runtime observation.
2. **Relationship direction.** The landlord profile has 35% relationship weight
   and 8% reservation spread. At score 50, `factor = 1` and the buy-side
   reservation is `0.92 × fair`; at score 85, `factor = 0.878` and the
   reservation is `0.92976 × fair`. The hidden acceptance threshold therefore
   worsens as standing improves.
3. **Installment omission.** Fixed leases have installment days `[1, 215]`.
   `leaseRentNight` only posts on those exact days; `settle_negotiated_lease`
   does not post a missed first installment. `contractedLeaseRentCents` treats
   every installment day before the current day as paid.

## Limits

- The fixed-seed 365-day dispatcher probe was **not** executed; no runtime claim
  is made about actual terminal cash, NAV, or harness faults.
- No `bun test`, full check chain, or live model provider was run.
- Committed artifacts were not used as proof of current behavior.


---

# Remediation verification (2026-12-31)

Re-verified against the current `src/farmbench/` source. All commands were run
with a 180s timeout in `/workspace/farmer-bench`.

## Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-negotiated-sale-and-lease-marketer-farmer.test.ts` | 16 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/negotiation-options-marketing.test.ts` | 9 pass, 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/workers-landlord.test.ts` | 28 pass, 2 fail (pre-existing LAND-06, see below) |
| `timeout 180 bun test tests/standing-pricing.test.ts` | 5 pass, 1 fail (pre-existing lender-interest, see below) |
| `timeout 180 bun test tests/unit/agent-sales-readiness-v2-negotiated-sale.test.ts` | 6 pass, 0 fail |
| `timeout 180 bun test tests/lease-settlement.test.ts` | 7 pass, 0 fail |
| `timeout 180 bunx biome check` on the seven touched files | 0 errors (10 pre-existing warnings in untouched code) |
| `timeout 180 bunx biome format --write` on `negotiation.ts` and `leases.ts` | formatted |

## Changed files and symbols

| File | Symbol / change |
|---|---|
| `src/farmbench/tools/registry/advanced-systems.ts` | `catalogSubjectMarkCents` (lease mark is per acre); `openNegotiationTool` (named landlord resolution, `UNKNOWN_LANDLORD` rejection); `settle_negotiated_sale` (`lotSettlementGuard`, removed narrow lien pre-check) |
| `src/farmbench/tools/registry/leases.ts` | `settle_negotiated_lease` (expiry guard, per-acre clamp, actual annual total in response, shared landlord resolver); new `resolveLeaseNegotiationLandlordId` |
| `src/farmbench/engine/negotiation.ts` | `seededReservationPriceCents` (inverse relationship factor for reservation spread); `negotiationRelationshipFactor` doc comment |
| `src/farmbench/engine/observe-alerts.ts` | `namedDeadlines` (accepted, unsettled sessions publish a settlement deadline with the settlement tool) |
| `tests/unit/agent-readiness-v6-negotiated-sale-and-lease-marketer-farmer.test.ts` | new 16-test regression suite covering NEG-01..NEG-09 |
| `tests/unit/engine/negotiation-options-marketing.test.ts` | updated stale relationship-direction assertion to the corrected contract plus output-direction counter-assertion |
| `tests/unit/entity-readiness/workers-landlord.test.ts` | updated stale LAND-10 accepted-session expectation to the corrected contract |

## Regression coverage map

| Finding | Test name (new suite unless noted) |
|---|---|
| NEG-01 | `NEG-01 lease negotiation opening is reachable > open_negotiation quotes a catalog parcel at the per-acre rent band` |
| NEG-02 | `NEG-02 accepted lease session expiry > settling after the window closes is refused without binding a lease` |
| NEG-03 | `NEG-03 negotiated lease rent unit > a multi-acre lease binds exactly the agreed per-acre rate times acres` |
| NEG-04 | `NEG-04 negotiated sale uses the shared lot settlement guard` (quarantined, pledged, clean) |
| NEG-05 | `NEG-05 reservation threshold follows standing in the farmer favour` (three tests) |
| NEG-06 | `NEG-06 late-bound lease collects a missed installment > a lease bound on day 2 posts day 1 and day 215 once each` |
| NEG-07 | `NEG-07 lease standing resolves the named landlord` (three tests) |
| NEG-08 | `NEG-08 accepted sessions appear on the named deadline wall` (two tests) |
| NEG-09 | `NEG-09 duplicate caller session ids are rejected > a fresh caller id is accepted and a duplicate is refused` |

## Pre-existing unrelated failures

- `tests/unit/entity-readiness/workers-landlord.test.ts` LAND-06
  (`positive: landlord reputation wins over buyer standing` and `negative:
  caller relationshipScore is echoed and ignored`): `adjustReputation(state,
  'landlord')` writes the abstract key, but `getCounterpartyReputation`
  remaps `'landlord'` reads to `landlordReputationKey(state)`
  (`landlord-hansen`, from the starting lease). Code identical to `HEAD`;
  outside this report's finding scope.
- `tests/standing-pricing.test.ts` `lender reputation terms price interest
  with a neutral no-op`: accrued debt differs from the test's manual accrual.
  Outside this report's finding scope.

## Limits

- No full suite, whole-repo type check, build, benchmark, or golden
  regeneration was run (per the remediation guardrails).
- No live model-provider or fixed-seed 365-day dispatcher run was executed, so
  terminal profitability is still not claimed; the fixes are validated by
  targeted source-level tests.
- `lat.md/` needed no edit: no lat.md claim was contradicted by the implemented
  behavior.

## Reference-artifact staleness

The `settle_negotiated_lease` description string in
`src/farmbench/tools/registry/leases.ts` now reads "per-acre rent" instead of
"rent". The generated reference file `docs/reference/tools/leases-2.json` still
carries the previous description text and was intentionally not regenerated
(per the remediation guardrails); refresh it with the normal docs generation
step when convenient.
