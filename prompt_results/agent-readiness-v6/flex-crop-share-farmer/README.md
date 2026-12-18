# Audit: The flex and crop-share lease farmer (agent-readiness-v6)

## Overall verdict

**Not functional** for the audited narrow strategy (a lease-terms tactician whose
edge is fixed, **flex** and **50/50 crop-share** term sheets).

- **Technical support:** The fixed-rent and per-acre/per-AUM grazing lease
  mechanics are largely live (creation, materialized field/parcel, day-1/day-215
  rent Night posting, notice/renewal/termination, crop-share *settlement*
  arithmetic, Night split postings, invariants, once-keyed ledger). But the two
  capabilities that define this persona are dead at the public tool surface:
  (1) `create_lease`'s exported schema does not admit `structure`, and every
  other lease creator hard-codes `fixed`/`grazing`, so a provider-facing agent
  cannot create a `flex` or `crop_share` lease at all; (2) `decide_rent_renegotiation`
  is exported with only `action`/`verb`/`dry_run` and its dispatcher validation
  schema rejects both `decision` and `answer`, so no request can ever be
  accepted or refused by a tool call. Both are **source-verified** and
  corroborated by committed tool manifests. Fixed-lease mechanics are therefore
  **partially functional**; the persona's term-sheet tree is **not functional**.
- **Economic result:** **Not verifiable.** No fixed-seed dispatcher probe and no
  live provider were run (operator forbids tests and did not authorize a probe).
  Source-derived arithmetic establishes real rent, flex and crop-share postings
  and a state-integrity defect (NAV treats an unnoticed late-created lease's
  installments as paid), but cannot prove that any seed is profitable for this
  persona. The committed reference artifact records all three reference seeds as
  unprofitable (**committed-artifact**, dated evidence only).

## Scope and evidence conventions

- **Persona:** an AI agent playing a 365-day season through the public tool
  surface, choosing lease terms per parcel, hitting notice deadlines,
  renegotiating where triggers allow, and settling shares without dispute. It
  buys no land and runs no owned-acre strategy. Land purchase/sale, production
  depth on the acres, marketing not caused by a lease term, and the farmer's home
  life / succession are out of scope.
- **Seed / ruleset / opening / horizon:** **no probe was run**, so no seed was
  exercised. Static defaults: `rulesetId: 'realism_v1'` and
  `livestock.detail: 'individual'` from
  `src/farmbench/engine/run-config.ts#resolveRunConfig` (lines 202–241);
  difficulty `standard`, observability `full`; horizon 365 days, four phases per
  day (`README.md`, `DAYS_PER_CROP_YEAR`). Opening state
  `src/farmbench/engine/scenario.ts#buildStartingState` (538–592) contains
  exactly one catalog starting lease, created without `structure` (so it settles
  as `fixed`), with landlord id `landlord-hansen`
  (`src/farmbench/engine/lease-shared.ts#NAMED_LANDLORD_ID`). Any evidence used
  below is labelled with its class; no seed-specific claim is made.
- **Evidence labels:** **source-verified** = derived from current
  `src/farmbench/**` and current docs (includes deterministic, module-level
  schema/validation introspection — no dispatcher call, no state mutation);
  **committed-artifact** = dated generated files, e.g.
  `docs/reference/tools/leases*.json` and `docs/reference/scripted-year-baseline.json`;
  **historical** = the prompt's post-remediation notes (leads only);
  **runtime-probed** = none.
- No `bun test`, full check chain, live model provider, fixed-seed dispatcher
  probe, or modification of source/tests/catalog/config/`lat.md` was performed.
  Runtime behavior was **not re-probed**; dispatcher success is never claimed.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 2 | FCS-C1, FCS-C2 |
| High | 1 | FCS-H1 |
| Medium | 2 | FCS-M1, FCS-M2 |
| Low | 5 | FCS-L1, FCS-L2, FCS-L3, FCS-L4, FCS-L5 |

See `findings-and-fixes.md` for exact file/symbol fixes, positive/negative
regression scenarios, and "Resolved since prior audit";
`verification.md` for the reality-vs-intent matrix and evidence inventory.

## Documents (one per section-3 stage)

1. `01-orientation.md` — `get_lease_status`, `get_land_auctions`,
   `get_observation`, `get_upcoming_obligations`.
2. `02-terms-and-acquisition.md` — `create_lease`, `bid_on_land_auction`,
   `settleLeaseAuction`, field/parcel materialization, duplicate guards.
3. `03-rent-and-renegotiation.md` — `request_rent_renegotiation`,
   `decide_rent_renegotiation`, `leaseRentNight`,
   `payableLeaseInstallmentCents`.
4. `04-notices-and-renewal.md` — `give_lease_notice`, `terminate_lease`,
   `renewLeasesOnNoticeDay`, notice keys and recurrence.
5. `05-crop-share-and-flex-settlement.md` — `settle_crop_share`,
   `settleDueCropShare`, `cropShareFiftyFiftyCents`,
   `flexLeaseRentWithTriggerCents`, split postings.
6. `06-pasture-terms.md` — `lease_pasture`, AUM/acre mutual exclusivity,
   field binding/materialization, later rent settlement.
7. `07-profit-and-repeatability.md` — tenant NAV, obligations, cash, cycle
   completion, technical support vs economic viability.
8. `findings-and-fixes.md` — ranked findings, fixes, regression scenarios,
   resolved items.
9. `verification.md` — registry/dispatch chain, caller search, evidence inventory.
