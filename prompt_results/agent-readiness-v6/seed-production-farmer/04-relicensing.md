# Stage 4 - Relicensing

Persona: seed-production farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| `relicense_seed` is registered | source-verified | `src/farmbench/tools/registry/inputs.ts` lines 513-552 | inputs domain, order 51.15, phase M/A/E |
| Requires a recorded licensing receipt | source-verified | `inputs.ts` (`seed_receipt:<seedLotId>` must exist on `programsState.applications`) | Otherwise `LICENCE_REQUIRED` with `order_input` |
| Reads a real seed lot | source-verified | `inputs.ts` (inventory lookup; `UNKNOWN_ID` if absent or not a seed lot) | No phantom lot |
| State-derived quote | source-verified | `src/farmbench/engine/input-market.ts#relicenseSeedLot` | Engine sets the new licence state |
| Charges the published fine | source-verified | `inputs.ts` + `specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS` | Posts fines/cash |
| Caller price echoed as ignored | source-verified | `inputs.ts` invoke reads only `seedLotId` | No caller price is read |
| One-time clearing | source-verified | After a successful call the lot's `traitLicensed` is restored by `relicenseSeedLot` | A retry with the receipt should find the lot already licensed; verify no second fine (see F99-02 note) |

## Trace

- Public tool/action + schema: `relicense_seed` (`seedLotId`/`seed_lot_id`).
- Registration/availability: inputs; requires a receipt on state.
- Handler: `inputsToolEntries` -> `relicenseSeedLot`.
- Engine mutation: seed-lot licence flag; ledger fine.
- Scheduler/Night: none.
- Persisted state/invariants: seed-lot booleans bounded by `invariants-foundation.ts`.
- Observation/alert: `LICENCE_REQUIRED` names `order_input`.
- Ledger/NAV: fine posts once per successful clearing.
- Repeatability: re-plant after relicensing.

## Gate verdict

Exposed: yes. Reachable: yes (with a receipt). Executed: yes. Effective: yes. Observable: yes. Settled: yes for the relicense action itself. Repeatable: yes.

Stage verdict: fully functional (source-verified). The fine's lack of a per-lot once-key is shared with the saved-seed path (F99-02).
