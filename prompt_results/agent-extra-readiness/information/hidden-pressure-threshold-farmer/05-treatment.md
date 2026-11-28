# Stage 5 — Treatment

## Contract

`spray_field`/`install_wildlife_control` must mutate state and charge the ledger.

## Implementation and live-caller chain

`installWildlifeControl` (`engine/wildlife.ts:570-662`) posts `crop_protection`/`cash` (`:619-631`), sets `cashCents` from `accountBalanceCents` (`:649`) and appends a `WC-###` control (`:613-618`). The public tool forwards `enforcePayback` (`:117-123`). `get_wildlife_status` (`:143-199`) is read-only.

## Evidence

- **source-verified:** ledger and state mutation chain.
- **runtime-probed:** default install returned `controlId:'WC-001'`, negative payback and `economicPaybackAdvisoryOnly:true`.

## Verdict

**Partial — [H1](findings-and-fixes.md):** treatment is real but threshold enforcement is opt-in.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
