# Stage 4: Review windows — lender-covenant collateral farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`file_lender_package` and `get_lender_status`; recognized documents, duplicate filing, incomplete-package limit/spread effects, review boundaries, rollover decisions and frozen-line recovery.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `file_lender_package` (`finance-credit.ts` / `finance.ts`) | source-verified |
| Provider schema / fallback | Document/package keys registered | source-verified |
| Dispatcher validation | Document names validated against a published set; year stamp required | source-verified |
| Handler | `engine/lender.ts#lenderPackageStatus` called at `finance-credit.ts:570`, `finance.ts:294,1099` | source-verified |
| Engine mutation | Complete package raises the draw limit and clears frozen-line state; incomplete packages apply a spread | source-verified |
| Scheduler / Night caller | `rolloverOperatingLine` (`lending-night.ts:164`) and `interestAccrualNight` apply rate/rollover once | source-verified |
| Persisted state / invariants | Package markers once per year; `assertStateInvariants` | source-verified |
| Observation / alert | Review-window deadlines and missing documents in `get_lender_status` and observation | source-verified |
| Ledger / NAV / scoring | Spread costs and rollover effects post once into debt/interest | source-verified |

## Positive path

A complete package filed inside the review window unlocks the operating line at the filed limit.

## Negative / guard path

Duplicate filing is a no-op; an incomplete package keeps the line frozen with a priced spread and names the missing documents.

## Exact source citations

- `src/farmbench/tools/registry/finance-credit.ts:570`
- `src/farmbench/engine/lender.ts#lenderPackageStatus`, `#operatingLineRollover`, `#rolloverOperatingLine`
- `src/farmbench/engine/finance/lending-night.ts:164`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
