# Verification

## What was verified

- The explicit settlement tool is registered through `advancedSystemsToolEntries` into the main registry (`src/farmbench/tools/registry.ts:203`), is phase `*`, checks `status === 'verified'` and the `credits settled` note, posts one `cash` debit / `other_income` credit pair, and writes the note (`advanced-systems.ts:1787-1868`).
- Verification of ecosystem credits sets `settlementQuoteCents` from `ecosystemCreditPaymentCents` and a `lastVerificationYearIndex` guard against same-year re-verification (`ecosystem-markets.ts:368-405, 421-491, 498-578`).
- Both Night paths are guarded: financial-lifecycle checks the note before paying (`financial-lifecycle.ts:249`), and the compliance sweep checks `ecosystemCreditsSettled` and the record's prior status (`ecosystem-markets.ts:683-689`).
- Contract-end arithmetic: `endsYearIndex = input.yearIndex + contractYears` with the one-year option (`ecosystem-markets.ts:170, 182-183, 36, 68-75, 408-415`), and expiry requires `day >= endsDay` in the same year or a later year (`ecosystem-markets.ts:623-635`).
- The default systems wiring passes catalog ecosystem programs into the finance system (`src/farmbench/engine/systems.ts:113-115, 215-228`), so the program lookup is not the blocker.
- Related at-most-once comparators: energy settlement skips sites whose `lastSettledYearIndex` equals the clock year (`diversified-enterprises.ts:766-785`) with live tool `settle_energy_contracts` (`diversification.ts:262-296`); non-crop insurance enforces a persisted settled-claim key before paying (`insurance.ts:1243-1260`, `non-crop-insurance.ts:120-151, 378-399`).

## What was not verified

- No dispatcher probe was authorized, so no runtime end-to-end run was performed. The dual-path double-credit probe is therefore **not verifiable in this run**, and the 365-day horizon claim is proven by source arithmetic, not by an executed run.
- Whether a re-verification can update `creditsIssued` without `settlementQuoteCents` (or vice versa) was not exercised; it is a latent risk behind F-05-3.
- No committed artifact or historical run was inspected.

## Queries used

- `grep 'credits settled' src/farmbench`
- `grep settle_ecosystem_credits src/farmbench`
- `grep expireEcosystemRecordsForState|ecosystemCreditsNavCents|ecosystemCreditsSettled src/farmbench`
- `grep claimPayoutCents|settleEnergyContracts src/farmbench`
- `grep ecosystemPrograms src/farmbench`
- `glob src/farmbench/engine/{ecosystem-markets,financial-lifecycle,non-crop-insurance,diversified-enterprises}.ts`

## Evidence summary

| Claim | Class | Evidence |
|---|---|---|
| Tool settles once and refuses replay | source-verified | advanced-systems.ts:1804-1809, 1845 |
| Night paths guarded by completion marker | source-verified | financial-lifecycle.ts:249; ecosystem-markets.ts:683-689 |
| Night settlement unreachable in 365 days | source-arithmetic | ecosystem-markets.ts:170, 182-183, 623-635; financial-lifecycle.ts:245 |
| Note-only vs typed-field guard divergence | source-verified | advanced-systems.ts:1845; ecosystem-markets.ts:359-365, 722-727 |
| Silent expiry without payment | source-verified | financial-lifecycle.ts:253-312 |
| Related controls are at-most-once | source-verified | diversified-enterprises.ts:774-785; insurance.ts:1243-1260 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime status: **not re-probed**.

## Enhancement pass

### Re-verified (source-verified / source-arithmetic)

- F-05-1: `endsYearIndex = startedYearIndex + contractYears` via `addYears` (`ecosystem-markets.ts:170, 849-856`); expiry requires a later year or `day >= endsDay` in the end year (`:623-635`), so a year-0 one-season record cannot expire in a 365-day run. Both Night callers gate on it (`financial-lifecycle.ts:245`, `compliance.ts:321`).
- F-05-2: tool checks/writes only the note (`advanced-systems.ts:1807, 1845`); `ecosystemCreditsSettled` is private (`ecosystem-markets.ts:359-365`); typed fields only at `:722-727`.
- F-05-3: Path A pays from `creditsIssued` with a note-only guard (`financial-lifecycle.ts:249, 257-260`); Path B pays `settlementQuoteCents` with the typed predicate (`ecosystem-markets.ts:683-695`).
- F-05-4: fall-through expiry with no payment or marker (`financial-lifecycle.ts:297-312`); NAV counts only verified unsettled records (`ecosystem-markets.ts:581-598`).
- F-05-5: no `inputSchema` (`advanced-systems.ts:1787-1796`); `settle_ecosystem_credits` absent from `REQUIRED_TOOL_ARGS` (`registry.ts:276-390`).
- F-05-6: notice id has no year (`financial-lifecycle.ts:284`) versus `ecosystem-markets.ts:711-715`.
- F-05-7: cancel guard is `status !== 'cancelled'` only (`programs.ts:1195-1197`); double clawback at `ecosystem-markets.ts:793-806`.
- NEW-01: re-verification is blocked only same-year (`ecosystem-markets.ts:466-468`) while the settlement marker is permanent (`:359-365`); the verify tool has no settlement guard (`advanced-systems.ts:1705-1783`).

### Could not be re-verified

- The dual-path collision probe and the 365-day unreachability at runtime: no dispatcher probe authorized. The unreachability is source arithmetic, not an executed run.
- Whether `creditsIssued` and `settlementQuoteCents` can diverge in practice (re-verification updates both together today): latent risk behind F-05-3.
- NEW-01's later-year settlement requires a run crossing year 1, outside the fixed horizon.

### Read / grep queries used

- `grep 'settle_ecosystem_credits' src/farmbench/tools/registry.ts` (output too large; read `registry.ts:270-399` directly).
- Direct reads: `engine/ecosystem-markets.ts:120-219, 340-429, 430-629, 630-874`, `engine/financial-lifecycle.ts:225-344`, `engine/compliance.ts:290-349`, `tools/registry/advanced-systems.ts:1640-1764, 1760-1879`, `tools/registry/programs.ts:1155-1264`, `tools/registry/registry.ts:270-399`.

### Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | 7 original findings + NEW-01 |
| source-arithmetic | F-05-1 horizon proof |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Runtime not re-probed; fixed setup unchanged (seed 42, current ruleset, "standard diversified farm", 365 days).
