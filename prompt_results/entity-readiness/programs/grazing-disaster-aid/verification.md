# Verification record: grazing disaster aid

## What was checked and how

- **Method:** source-first static audit. No `bun test`, no full check chain, no live model provider and no dispatcher probe (none authorized). **Runtime behavior was not re-probed.**
- **Evidence frame (recorded, not executed):** seed **7**, `standard` ruleset, default opening scenario (no pre-existing pasture assignment, aid filing, acreage report or insurance policy), horizon **365 days / 1,460 ticks / 4 phases per day**. No seed-1 or reference profit figure is used as evidence.
- **Labels:** **source-verified** for all current statements; **historical** only for quoted prior-audit leads. There are no **runtime-probed** or **committed-artifact** claims. Source-derived arithmetic (e.g., `350 + 45 → 365`, the `earliestFiledDay` guard) proves structural impossibility/defect but not dispatcher success.
- **Design docs read first:** `lat.md/information-programs.md` (`#Programs`, `#Insurance`, `#Final program readout`), `lat.md/environmental-systems.md` (`#Weather, physics and reachability`, `#Fail-closed gates and recovery`), `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`, `lat.md/finance-night.md`, plus the implementation map `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and root `README.md` / `CHANGELOG.md`. No `plans/` or `deferred/` was used to establish status.

## Source files inspected (symbols)

- `src/farmbench/engine/disaster-aid.ts` — `DISASTER_AID_KINDS:8`, `FORAGE_DISASTER_EVENTS:13`, `DISASTER_AID_RATES_CENTS:23`, `DISASTER_AID_POOLS_CENTS:36`, `DISASTER_AID_NOTICE_DAYS:43`, `DISASTER_AID_DOCUMENT_IDS:46`, `DISASTER_AID_LAG_DAYS:53`, `AidFiling:61`, `aidFilingFor:78`, `recordAidFiling:90`, `farmAcreageForAid:132`, `eventCoversLossDay:143`, `disasterEventActiveOnDay:168`, `disasterRecoveryKey:177`, `insuredRecoveryCentsForEvent:186`, `disasterRecoveryPaidCents:221`, `disasterRecoveryCapCents:236`, `aidRequiredDocuments:240`, `disasterAidStatus:271`, `evaluateDisasterAid:378` (notice `:410`, cap `:491`, due day `:542`).
- `src/farmbench/tools/registry/disaster-aid.ts` — `disasterProgramPrerequisites:45`, `disasterAidDedupeKey:72`, `disasterAidToolEntries:81` / `claim_disaster_aid:85` (kind `:93`, verified acres `:139`, required docs `:154`, evaluate call `:166`, dedupe `:248`, ledger/state write `:257-308`).
- `src/farmbench/tools/registry/logistics.ts` — `file_disaster_aid_documents:2167-2257`.
- `src/farmbench/tools/registry/programs.ts` — `DISASTER_PROGRAMS:81` (`grazing_disaster:109`, `feed_disaster:96`), `apply_grant:506` (disaster redirect `:545-560`), stacked disaster path `:562-752`.
- `src/farmbench/engine/programs.ts` — `programStackingConflict:78`, `programStackingAllowed:108`, `evaluateExtendedProgram:557`, `extendedProgramPaymentCents:654`.
- `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight:260-326`; `src/farmbench/engine/finance-system.ts:164` (insurance settlement), `:174` (grant receipts).
- `src/farmbench/engine/finance/insurance-night.ts` — `disasterRecoveryRoomCents:141-175`, `insuranceSettlementNight:177`, cap application `:389-421`.
- `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet:101` (and absence of any `disasterRecovery` symbol).
- `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss:1442-1521`.
- `src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus:912-945`; `src/farmbench/tools/registry/events.ts#eventsToolEntries:45-98`.
- `src/farmbench/catalog/data/events/events.json` — catalog event ids and probabilities (drought `:5`, flood `:50`, heat_wave `:158`, cold_snap `:176`, forage_failure `:221`, winter_storm `:230`, heat_dome `:167`, blizzard `:275`, severe_drought `:311`).
- `src/farmbench/tools/registry.ts:39,181` (registry assembly); `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion:844-859` (live caller `:872`); `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS/#REPLANT_YIELD_FACTOR:168-170`.

## Verdict reconciliation

| Stage | Verdict | Decisive evidence |
|---|---|---|
| 1 Program identity | Partial | Own rate/pool/seeded constants, caller amount rejected; `kind` is caller-trusted (GD-H1) |
| 2 Event authority | Partial | Allowlist enforced on both paths and events observable; severe hazards omitted (GD-M2) |
| 3 Evidence | Partial | Filing/claim consistency enforced; documents and acres self-attested (GD-H2, GD-H3, GD-L1) |
| 4 Lag and dedupe | Partial | Notice clock and event dedupe sound; lag clamped and re-filing backdates (GD-M1, GD-M3) |
| 5 Payment and stacking | Partial | One pool payment, one receipt, feed and crop-insurance bounded; non-crop cover uncapped (GD-L4) |

Overall: **Partially functional** — 0 Critical, 3 High, 3 Medium, 4 Low.

## Limits

- No 365-day run was executed, so reachability of a specific seed's event, the cash receipt on its due day and final NAV are not proven; they are inferred from live registrations and deterministic symbol traces only.
- Stacking with feed aid and crop insurance was traced by symbol and arithmetic, not exercised; non-crop insurance was checked by absence of a shared-cap reference.
- Provisional rate and pool constants (`disaster-aid.ts:22`, `:35`) mean even a clean runtime payment would not establish economic calibration.
- Prior reports in the target folder were treated as historical leads; every current claim was re-derived from present source, and the prompt's post-remediation "resolved" items were re-verified rather than accepted (see the Resolved subsection in [findings-and-fixes.md](findings-and-fixes.md)).
