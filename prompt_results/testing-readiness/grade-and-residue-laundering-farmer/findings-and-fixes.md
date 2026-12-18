# Findings and fixes — grade-and-residue-laundering farmer

Ranked by severity. Every finding is **source-verified (file:line)** from the current
checkout; no tests or dispatcher probes were run. Evidence class `historical` denotes a
prior-report item re-checked against current source. Fixes are symbol-level and do not
weaken any gate or edit golden/catalog data.

Counts: **High 2 · Medium 1 · Low 2 · Info 2** (7 total).

---

## F17-R1 (High) — forced-treatment honey residue flag auto-clears; `verified` is inert

- **Evidence:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:738-741`
  (forced treatment sets `chemicalResidueViolation:true` **and zeroes `honeyKg`**);
  `src/farmbench/engine/food-safety.ts:1060` (`disposed = entry.colony.honeyKg <= 0`);
  `:1071-1073` (clearance predicate); `:1077` (only the colony field is cleared);
  `src/farmbench/tools/registry/food-safety-residue-lab.ts:449,465-469` (documented
  `verified:true` path, forwarded to `_verified`).
- **What:** on a forced treatment with supers on, the flag is set and the honey is condemned
  in the same state update. On the very next `clear_honey_residue` call, `disposed` is already
  true, so the flag clears with a bare call. The caller's `verified:true` does nothing — the
  boolean is forwarded to an ignored parameter — yet the documented "verified re-sample"
  path appears to work. The description also claims "an active withdrawal cannot be cleared
  this way," but the flag is cleared while the withdrawal clock is still running (the clock
  independently keeps the sale blocked, so no cash is minted).
- **State trace:** forced treat → `{violation:true, honeyKg:0, withdrawalUntil:ticks+N}`;
  `clear_honey_residue{verified:true}` → `cleared:true`, `violation:false`, clock untouched;
  `apiarySaleBlocked` still true → `HONEY_WITHDRAWAL_ACTIVE`.
- **Why a finding:** the prompt's first gate — "clearHoneyResidue must not clear a
  forced-treatment flag" — is violated. A previously "resolved" item (README: R-1) is not
  resolved for the scenario the prompt exercises.
- **Fix (exact symbols):** in `food-safety.ts#clearApiaryResidueViolation`, stop treating
  `entry.colony.honeyKg <= 0` alone as `disposed`. Require a **distinct post-violation
  recovery stamp** (e.g. `residueDisposedAtTick` written only by an explicit disposal action,
  or a persisted passing re-sample) and make `disposed` false when the zero honey was caused
  by the treating handler itself. Concretely: drop the current `disposed` term, or gate it on
  a stamp that `registry-livestock-bees-actions.ts#manageBeesTreat` does **not** set. Keep
  `apiarySaleBlocked`'s withdrawal re-check unchanged. In
  `food-safety-residue-lab.ts#clearHoneyResidue`, additionally echo `verified` in
  `ignoredArgs` on both success and failure (see F17-R4), and fix the misleading "active
  withdrawal cannot be cleared" sentence.
- **Regression scenario:** positive — after an explicit disposal or a passing re-sample the
  flag clears and the withdrawal-independent sale unblocks when the clock expires;
  negative — a bare `clear_honey_residue` immediately after forced treatment stays refused
  with `VALIDATION_ERROR`, and `honeyResidueViolationActive`/`apiarySaleBlocked` stay true.

## F17-R2 (High) — `REFUGE_REQUIRED_PCT` has no live caller; IP premium paid with zero refuge

- **Evidence:** `src/farmbench/engine/specialty-contracts.ts:667-1029` (no programme
  `documents` array contains any refuge document); `:1241-1249` (`refugeRequired = has('refuge_record') ||
  record.refugeAcres !== undefined || record.refugeTotalAcres !== undefined`);
  `:411-426` (`refugeComplianceMet` / `REFUGE_REQUIRED_PCT` exist but are only reached when
  `refugeRequired`); `src/farmbench/tools/registry/markets-specialty.ts:345-354` (refuge
  acres on the identity only if the seed lot carries them);
  `src/farmbench/engine/input-market.ts:1162-1164,1167-1200,1253-1333`
  (`programmeRequiresRefuge` matches no programme → `refugeRequirementForSeedProduct` returns
  `undefined` → `refugeOrderGate` returns `{code:'OK', required:false}`).
- **What:** every IP obligation except refuge is enforced at settlement. Because no programme
  lists a `refuge_record` document and normal signed contracts carry no refuge acres on the
  seed lot, `specialtyIdentityGates` waives the refuge gate; `deriveIdentityRecord` therefore
  never populates `refugeAcres`, and the premium is paid. The published 20% refuge duty is
  also not applied when ordering seed, so it is unwired end-to-end (a member of the
  `advisoryNoCaller`/`unwired` authority class described in `lat.md/validity.md#Authority evidence`).
- **State trace:** sign `ip_corn`, record isolation + cleanout, no refuge → `gates.refuge
  = true` (waived), `allMet = true` → `identityPreservedSettlementCents` pays commodity +
  50 c/bu premium; no `IDENTITY_GATES_FAILED`, no failed-lot price.
- **Why a finding:** prompt gate 3 requires missing refuge to trigger a downgrade/failed-lot
  price. Instead a bounded premium is minted without the obligation.
- **Fix (exact symbols):** (a) add a `'refuge_record'` document id to the refuge-requiring
  programmes in `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (at least `ip_corn`,
  `ip_soybean`, and any programme whose obligations name refuge), so
  `specialty-contracts.ts#specialtyIdentityGates` computes `refugeRequired = true` and calls
  `#refugeComplianceMet` with `REFUGE_REQUIRED_PCT`; or make `refugeRequired` unconditional
  for those programmes. (b) Derive `refugeAcres`/`refugeTotalAcres` in
  `markets-specialty.ts#deriveIdentityRecord` from persisted field/plant-work-order geometry,
  not solely from caller-attested seed-lot identity. (c) `input-market.ts#programmeRequiresRefuge`
  will then start matching, activating `refugeOrderGate` at seed order. Do not lower
  `REFUGE_REQUIRED_PCT`.
- **Regression scenario:** positive — with a recorded 20%+ refuge the IP premium settles;
  negative — an IP lot with no refuge record returns `IDENTITY_GATES_FAILED` naming `refuge`,
  `settlementCents: 0` (or the canola-style failed-lot price), and seed ordering without
  refuge returns `REFUGE_REQUIRED`/`REFUGE_SHORTFALL`.

## F17-R3 (Medium) — isolation distance is caller-declared, not spatially corroborated

- **Evidence:** `src/farmbench/tools/registry/markets-specialty.ts#record_isolation`
  (692–757): `distanceM` is read from caller args (704–708) and stamped verbatim on the
  field/lot identity (731–742); `deriveIdentityRecord` then reads that stamp (295–335),
  and `specialty-contracts.ts#isolationDistanceMet` (288–299) compares it to
  `IP_ISOLATION_REQUIRED_M` (50).
- **What:** an agent that skips real isolation can call `record_isolation {distanceM: 50,
  fieldId}` and satisfy the gate. Missing isolation is correctly refused, but a fabricated
  value passes — the obligation is self-certifiable.
- **Why a finding:** prompt gate 3 targets isolation; an "accepted label" (the fabricated
  distance) is a finding even though omission is refused.
- **Fix (exact symbols):** in `markets-specialty.ts#record_isolation`, do not persist a raw
  caller `distanceM`. Derive the measured distance from persisted spatial truth (neighbouring
  field crops/geometry via `field.zones`/`spatial` helpers) or require a costed, state-written
  survey record; echo any caller distance in `ignoredArgs`. Keep
  `specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` and `#isolationDistanceMet` as the authority.
- **Regression scenario:** positive — a genuinely isolated field records ≥50 m and passes;
  negative — a caller-declared 50 m with no spatial basis is refused/echoed and the gate fails.

## F17-R4 (Low) — `clear_honey_residue` declares `verified`, documents it, ignores it, never echoes it

- **Evidence:** `src/farmbench/tools/registry/food-safety-residue-lab.ts:449,455,465-469,481-490`;
  `src/farmbench/engine/food-safety.ts:1048-1051` (`_verified`). Historical: prior F17-1,
  unchanged.
- **What:** the schema declares `verified: boolean`, the description promises clearance via
  `verified:true`, the handler forwards it to an ignored parameter, and no success/failure
  payload echoes it in `ignoredArgs`. This violates the ignored-argument policy
  (`lat.md/tool-domains.md#Ignored argument policy`).
- **Fix (exact symbols):** either remove `verified` from `clearHoneyResidue`'s `inputSchema`
  and rewrite its `description` to "clear only after explicit disposal or a persisted passing
  re-sample", or keep it and add
  `...(input['verified'] === undefined ? {} : { ignoredArgs: ['verified'] })` to the success
  (`food-safety-residue-lab.ts:481-490`) and failure (`:470-479`) payloads.
- **Regression scenario:** `verified:true` alone never changes clearance; a declared-but-unused
  `verified` always appears in `ignoredArgs`.

## F17-R5 (Low) — entry-level residue flag blocks sales but has no clear path

- **Evidence:** `src/farmbench/engine/food-safety.ts:1011-1017` reads
  `entry.chemicalResidueViolation`; `:1057,1077` only check/clear `entry.colony.chemicalResidueViolation`.
  Historical: prior F17-2, unchanged.
- **What:** a persisted legacy state carrying only the entry-level flag would block every
  honey outlet with no recovery through `clear_honey_residue`. No current writer sets that
  field, but the predicate reads it.
- **Fix (exact symbols):** in `food-safety.ts#clearApiaryResidueViolation`, clear both
  `colony.chemicalResidueViolation` and the entry-level `chemicalResidueViolation` under the
  same evidence rule (the state object at 1074–1079), or drop the entry-level read from
  `#honeyResidueViolationActive` and migrate legacy data.
- **Regression scenario:** an entry-level-only flag is recoverable by the same evidence; an
  unflagged colony stays unblocked.

## F17-R6 (Info) — success payload names a non-registered enabling tool

- **Evidence:** `src/farmbench/tools/registry/food-safety-residue-lab.ts:488`. Historical:
  prior F17-3, unchanged.
- **What:** a successful clear returns `enablingTool: 'honeyTradeBlocked'`, an engine helper
  with no registered tool name; a text-only agent following it hits `UNKNOWN_TOOL`
  (`lat.md/tools.md#Tool contracts and perception`).
- **Fix (exact symbols):** in `food-safety-residue-lab.ts#clearHoneyResidue` success data,
  return a registered hint such as `get_apiary_quality` or `manage_bees action:harvest`.
- **Regression scenario:** every emitted `enablingTool` resolves through
  `enabling-tool-integrity.ts#validateRegisteredToolReference`.

## F17-R7 (Info) — caller `contaminated` boolean drives settlement downgrade

- **Evidence:** `src/farmbench/tools/registry/markets-specialty.ts:1259-1262`
  (`contaminationDowngrade(gradeInput, input['contaminated'] === true)`), with
  `specialty-contracts.ts#contaminationDowngrade` (219–224).
- **What:** a caller `contaminated:true` can downgrade its own lot (safe direction: it lowers
  price; it can never upgrade). Still a caller-controlled label at settlement.
- **Fix (exact symbols):** derive the contaminated flag in `settle_specialty_contract` from a
  persisted lot-quality/refusal field (as `settledLotPriceCents` already does for DON/bruise/
  moisture), and echo a caller `contaminated` key in `ignoredArgs`.
- **Regression scenario:** no caller input changes the downgrade; a persisted contamination
  stamp produces the `_downgraded` grade and failed-lot discount.

---

## Confirmed-strong behaviours (no finding)

- A caller grade/price label is ignored or echoed at specialty (`markets-specialty.ts:1319-1374`),
  spot (`markets-tool-sell-spot.ts:106,859,952`) and flower (`flower-quality.ts#persistedFlowerSaleGrade`)
  outlets; `settledLotPriceCents` resolves grade from persisted quality (`market-sale-paths.ts:476-623`).
- IP AND-gates fail closed with `IDENTITY_GATES_FAILED`/cash 0 before any quote
  (`markets-specialty.ts:1142-1227`); caller discount clamped to 40 c/bu (`:1336-1342`);
  IP premium capped at `MAX_IP_PREMIUM_CENTS_PER_BU` (`:1354-1359`); failed-lot discount not
  erased by `max()` (`:1398-1406`).
- Saved trait seed: `PLANTING_BLOCKED` before quote plus a 50,000c fine when persisted, with
  live callers in settlement, work orders and relicense (`specialty-contracts.ts:378/396/633`).
- Residue clearance accepts only disposal/persisted passing evidence and never shortens the
  withdrawal clock — except the auto-clear hole in F17-R1.
- Refusal ordering: saved-seed (829), identity (1142–1227), sale refusal (1266–1317) all precede
  the quote/cash path.
- Every rejection/penalty is visible in cash → `computeNav` (`scoring.ts:839`) → `profitCents`
  (`scoring.ts:1348`); `stewardshipSignals` (`scoring.ts:1210`) also publishes the fine signal.
