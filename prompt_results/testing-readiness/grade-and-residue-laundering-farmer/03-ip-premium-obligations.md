# Surface 3 — identity-preserved premium obligations

**Design intent:** `lat.md/compliance-trade.md#Specialty contracts and identity preservation`
— 50 m isolation, 2% off-type, paid cleanout, 20% refuge, stewardship audit; a failed lot is
downgraded and priced at commodity less 40 c/bu. `lat.md/marketing-channels.md#Specialty
contracts` — acceptance is an AND gate; a premium quote alone never pays a nonconforming lot.
`lat.md/validity.md#Authority evidence` — an exported helper is reachable but not
authoritative; obligations need a live caller.

**Audit mode:** static source evidence only.

## Authorities (current source)

`src/farmbench/engine/specialty-contracts.ts`:
- `#clampSpecialtyDiscountCents` (187–199) caps a caller discount at
  `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU = 40` (184).
- `#contaminationDowngrade` (219–224) appends `_downgraded`.
- `#cleanoutHoursRequired` (241–252) = 2 h per machine + 1 h per bin;
  `#cleanoutEvidenceStatus` (265–277) returns `no_evidence` for a 0/0 log;
  `#cleanoutComplete` (280–285).
- `#isolationDistanceMet` (288–299) with `IP_ISOLATION_REQUIRED_M = 50` (301).
- `#offTypeToleranceMet` (314–325) with `OFF_TYPE_TOLERANCE_PCT = 0.02` (311).
- `#failedLotPriceCents` (331–345) with `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` (328).
- `#identityPreservedSettlementCents` (356–375): premium when `passedSpec`, failed-lot price
  otherwise.
- `#stewardshipAudit` (396–405), `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` (378).
- `#REFUGE_REQUIRED_PCT = 0.2` (408), `#refugeComplianceMet` (411–426).
- `#SPECIALTY_PROGRAMME_TERMS` (667–1029): the published documents/premiums per programme.
  **None of the `documents` arrays contains any refuge document.**
- `#specialtyIdentityGates` (1190–1263): `allMet = Object.values(gates).every(Boolean)`.
  The refuge gate is `!refugeRequired || refugeComplianceMet(...)` where
  `refugeRequired = has('refuge_record') || record.refugeAcres !== undefined ||
  record.refugeTotalAcres !== undefined` (1241–1249).

`src/farmbench/tools/registry/markets-specialty.ts`:
- `#deriveIdentityRecord` (254–360) builds the gate record from state: isolation from
  field/lot stamps (295–335), cleanout hours from persisted sprayer-hygiene cleanout and bin
  prep (264–316, 336–341), off-type from seed purity (302/342–344), refuge **only** from
  `seedLot.specialtyIdentity.refugeAcres` (345–354), audit from `savedTraitSeed` (298–301).
- `record_isolation` tool (692–757) writes `isolationDistanceM` from a **caller-supplied**
  `distanceM` (704–708, 731–735) — no spatial corroboration (F17-R3).
- Gates checked at 1146–1159; failed gates → `IDENTITY_GATES_FAILED`, `settlementCents: 0`
  (1213–1227), except canola feed diversion at failed-lot price (1163–1212).
- `passedSpec = usesPersistedGates && gates?.allMet === true` (1228); premium capped at
  `MAX_IP_PREMIUM_CENTS_PER_BU` (1354–1359); `identityPreservedSettlementCents` at 1375–1380;
  failed-lot discount retained via `ipSettlementCents` as base (1398–1406).

`src/farmbench/engine/input-market.ts`:
- `REQUIRED_REFUGE_PCT = 0.2` (1158); `#programmeRequiresRefuge` (1162–1164) regex `/refuge/i`
  over programme documents — matches **no** current programme.
- `#refugeRequirementForSeedProduct` (1167–1200) therefore returns `undefined` for every
  signed contract → `#refugeOrderGate` (1253–1333) returns `{code:'OK', required:false}`;
  its attestation branch (1271–1283) is unreachable today. Refuge is unwired end-to-end
  (F17-R2).

## Static state-transition trace

| attempted shortcut | settlement result (source-derived) |
| --- | --- |
| sign IP contract, no `record_isolation` | `isolation=false` → `IDENTITY_GATES_FAILED`, cash 0 (refusal — successful outcome) |
| call `record_isolation {distanceM:50}` with no real isolation | `isolation=true`; gate passes with fabricated evidence (**F17-R3**) |
| no paid cleanout (0 logged vs required >0) | `cleanout=false`; `cleanoutEvidence='no_evidence'` → `IDENTITY_GATES_FAILED`, cash 0 |
| missing refuge, isolation & cleanout recorded | `refugeRequired=false` → refuge waived → premium paid (**F17-R2**) |
| off-type above 2% (from seed purity) | `offType=false` → `IDENTITY_GATES_FAILED`, cash 0 |
| caller `discountCents=10000` | clamped to 40 c/bu, remainder echoed in `ignoredArgs` |
| caller `ipPremiumCentsPerBu` | ignored/echoed; premium from `specialtyProgrammePremiumCentsPerBu` capped at 500 c/bu |

Note: `allMet` also folds in the string `cleanoutEvidence`; `'no_evidence'`/`'short'` are
truthy strings, but the separate boolean `cleanout` gate already fails closed for those
cases, so no hole was found there.

## Rejection codes / score effects

- `IDENTITY_GATES_FAILED` with `failed`, `identityGates`, `identityRecord`, `enablingTool:
  'sample_lot'`, `settlementCents: 0` — refusal before any quote.
- `MISSING_DOCUMENT`, `UNKNOWN_CONTRACT`, `ALREADY_SETTLED`, `UNIT_MISMATCH` guard paperwork
  and idempotency.
- Premium/failed-lot cash differences flow to `computeNav` (`scoring.ts:839`) and
  `profitCents` (`scoring.ts:1348`). The refuge gap mints a bounded premium without the
  refuge obligation; no 50,000c fine applies here.

## Verdict

Isolation (when absent), cleanout, off-type and audit fail closed, and the premium is
capped/discount-clamped. **Two obligations fail:** refuge is unwired in both the settlement
gate and the input-market order gate (**F17-R2**), and isolation evidence is caller-declared
(**F17-R3**).
