# Stage 5 — Cancel

Design intent: cancellation must apply an engine-derived spot buyback and a published penalty.

**Status: works. (source-verified)**

`cancel_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:1147`) requires an open contract (`:1163-1168`) and positive engine spot (`:1170-1178`). It calls `contractCancelOutcome` (`marketing-contracts.ts:1463-1516`) with contract price, engine spot and an optional in-band caller fee (`:1183-1191`). The helper computes `buybackCents = quantity × (spotPrice + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT)` (`:1501-1504`, 15c/u at `:131`), `feeCents` from the cancellation band (`:1480-1500`) and `netCents = contractedCents − buybackCents − feeCents` (`:1505-1515`).

The tool posts `netCents > 0` as cash debit / marketing credit, or `netCents < 0` as marketing debit / cash credit after `INSUFFICIENT_FUNDS` (`:1199-1240`), sets an excused `cancelled` status (`:1241-1251`) and emits `CONTRACT_CANCELLED` (`:1266-1277`). No caller buyback price is accepted.

**No finding for the buyback.** Out-of-band caller fees are reported via `ignoredFeeOverride`, not rejected (F-05).

Live chain: `cancel_forward_contract` (`:1147`) → `contractCancelOutcome` (`marketing-contracts.ts:1463`) → `postLedgerEntry` (`advanced-systems.ts:1201,1227`) → status (`:1260`).
