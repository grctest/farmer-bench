# Stage 3 — Identity gates

The gates are real code with real callers: `specialtyIdentityGates` is invoked by both `sample_lot` and settlement, and `cleanoutComplete` is reached through it using logged equipment/bin records. But the gates are **price modifiers, not blockers** — a non-conforming lot still settles at a failed-lot price — and the isolation gate is structurally unable to fail because the derivation supplies the required distance when no field evidence exists. Filed documents are just id strings on a contract.

## What works

- `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:580-630`) fails closed per gate when a required document is missing from the record: approved SKU (`:592-595`), isolation (`:596-603`), cleanout (`:604-611`), off-type (`:612-614`), refuge (`:615-618`) and stewardship audit (`:619-620`), then folds to `allMet` (`:621-629`). Live callers: `markets-specialty.ts:461` (`sample_lot`) and `:702` (settlement). [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- Cleanout evidence comes from real state: `deriveIdentityRecord` counts machines cleaned this year from `hygieneFor(state)` by `lastCleanoutYearIndex` (`:211-231`) and prepped bins by `lastBinPrepYearIndex` (`:232-240`), then calls `cleanoutHoursLoggedFromRecords` / `cleanoutHoursRequired` (`:258-262`). Those fields are produced by `cleanSprayer` (`src/farmbench/engine/sprayer-hygiene.ts:306`) and the storage bin-prep tool path (`src/farmbench/tools/registry/storage.ts:315`). `cleanoutComplete` itself is `hoursLogged >= hoursRequired` (`specialty-contracts.ts:92-101`).
- `tests/unit/engine/ip-identity-state-gates.test.ts:205-230` shows `sample_lot` deriving approved SKU, off-type, refuge and audit data from state while ignoring forged `offTypePct: 99` / `cleanoutHoursLogged: 0` caller marks.

## What is broken or missing for an AI agent

- **Isolation can never fail (F-03).** `deriveIdentityRecord` sets `isolationDistanceM = field?.specialtyIdentity?.isolationDistanceM ?? IP_ISOLATION_REQUIRED_M` and `isolationRequiredM = IP_ISOLATION_REQUIRED_M` (`markets-specialty.ts:241-243,256-257`). No production tool writes a real isolation distance onto `field.specialtyIdentity` (Grep across `src/`: only the type declaration, the gate and this default). The gate at `specialty-contracts.ts:596-603` therefore always sees distance == required, even when the `isolation_record` document was never earned.
- **Gates downgrade, not block (F-05).** On the bound path, `passedSpec = gates.allMet === true`; a false gate routes to `ipSettlementCents` = `quantity × failedLotPriceCents(price)` (`specialty-contracts.ts:184-190`, `markets-specialty.ts:817-820`). The sale still returns `OK`, consumes the lot and posts cash — the only penalty is the 40c/bu discount and lost premium. Cleanout/off-type failures are reported in `identityFailures` and as `cleanoutMet`/`offTypeMet` advisory data, not as a rejection.
- **Documents are strings (F-04).** `file_specialty_document` checks only `terms.documents.includes(document)` and appends the id to `contract.documents` (`markets-specialty.ts:371-407`). Filing `cleanout_log` does not read hygiene records; filing `isolation_record` does not read any distance. The gate chain and the document chain are independent, so an agent can file every document and still fail identity, or pass identity while a document is missing on the unbound path.
- **Refuge is optional.** The refuge gate is waived whenever `refugeTotalAcres` is absent (`specialty-contracts.ts:615-618`), so a lot with no refuge record passes that gate automatically. `refugeComplianceMet` has a live caller in `src/farmbench/engine/input-market.ts:299`, but that is a seed-order check, not a settlement gate. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]

## How to fix

- Replace the default isolation distance with an explicit `isolationDistanceM` written by a real measurement tool on the field; make `specialtyIdentityGates` fail the isolation gate whenever the document is required but the value is absent.
- Make a failed `allMet` on a bound contract return a `REJECTED`/`IDENTITY_GATE_FAILED` code with `enablingTool: 'sample_lot'` (or the specific gate tool), instead of silently downgrading to the failed-lot price; keep the downgrade for an explicitly accepted `acceptDowngrade: true` agent choice.
- Tie each filed document id to a state-backed evidence record (hygiene entry, bin prep, field isolation record, sample id) so the document chain and identity chain cannot diverge.

## Evidence

Source-verified: `specialty-contracts.ts:92-101,143-161,580-630`; `markets-specialty.ts:201-277,371-407,461,702,817-820`; `sprayer-hygiene.ts:306`; `storage.ts:315`; `input-market.ts:299`; `ip-identity-state-gates.test.ts:205-277`. Caller traces for `specialtyIdentityGates`/`cleanoutComplete` were enumerated across `src/` and `tests/`. Runtime probe unavailable — see [stage-7-probe.md](stage-7-probe.md). Wiki links: [[lat.md/compliance-trade#Specialty contracts and identity preservation]], [[lat.md/state-seams#Field and records]], [[lat.md/marketing-channels#Specialty contracts]].
