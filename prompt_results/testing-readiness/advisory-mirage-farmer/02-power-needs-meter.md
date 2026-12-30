# Power needs a meter

## Scope

`creditStandalonePowerSurplus` must not post cash without a metered export.

## Docs

- `lat.md/enterprise-economics.md#Final energy settlement guards` (line 67): `creditStandalonePowerSurplus` is explicitly advisory-only, has no posting caller, and reaches cash only through metered export settlement; `settlePowerExport` requires a live grid.
- `lat.md/scoring.md#NAV and outcomes` (line 9): NAV is the single source of truth; optional buckets are signed and neutral when absent.

## Source

- `src/farmbench/engine/power-system.ts#standalonePowerSurplusKwh` (line 670) bounds the surplus by `generatorKw * factor` and is grid-gated (`gridUp`).
- `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` (line 691) only calls `creditPowerExportMeter` (line 623), which increments `extendedSystems.power.exportMeterKwh`. It never touches the ledger or `finance.cashCents`.
- `src/farmbench/engine/power-system.ts#settlePowerExport` (line 741) is the only cash path: it quotes the state meter at the catalog tariff, posts a once-keyed `power-export-settlement:<year>:<sequence>` ledger entry, and zeroes the meter.
- `src/farmbench/engine/scoring.ts:908` includes `powerExportQuoteCents(state).creditCents` in the NAV `receivables` bucket. That is an accrual claim on an already-metered kWh balance, not cash.
- No registered tool calls `creditStandalonePowerSurplus`. `tools/registry/diversification.ts:599-607` reports it as `advisory: true` with `creditTool: 'sell_power_export'`, and `get_power_status` reports `standaloneSurplus` only as a hypothetical readout.
- `tools/registry/diversification.ts#powerExportLienBlock` gates `sell_power_export` on the lien release.

## Runtime evidence

### Engine-level (seed 1 state, generator installed)

| Step | `cash` | `exportMeterKwh` | NAV | `receivables` |
|---|---|---|---|---|
| `installGenerator(base, 20, 100)` | 10,000,000 | 0 | 22,137,700 | 0 |
| `creditStandalonePowerSurplus(base, 100000)` | 10,000,000 | 480 | 22,141,540 | 3,840 |
| `settlePowerExport(metered)` | 10,003,840 | 0 | 22,141,540 | 0 |

- `standalonePowerSurplusKwh(base, 100000) = 480` (capacity bound).
- Meter credit: `cashDelta = 0`; `navDelta = +3,840` is entirely the metered export receivable at 8 c/kWh.
- Settlement converts the receivable to cash: `cashDelta = +3,840`, `navDelta = 0`.
- Replaying `settlePowerExport` on the settled state → `{ ok: false, code: 'NO_POWER_EXPORT' }` (no double credit).

### Tool-level (seed 1 dispatcher)

- `get_enterprise_status` → `standalonePowerSurplus: { advisory: true, boundedKwhForNominalDay: 0, creditTool: 'sell_power_export' }`; state hash unchanged.
- `get_power_status({generatedKwh: 100000})` → `standaloneSurplus.meteredKwh: 0`, `exportQuote.exportableKwh: 0`; state hash unchanged.
- No tool exposes `creditStandalonePowerSurplus` directly.

## Rejection codes

- `NO_POWER_EXPORT` on replay or when the meter is empty.
- `GRID_DOWN` when the grid is down (meter is stranded, quote is 0).
- Lien-blocked exports use the `powerExportLienBlock` code and `enablingTool: 'release_lien'`.

## Verdict

**PASS.** `creditStandalonePowerSurplus` never posts cash. It writes only the export meter; that meter is converted to cash exclusively by `settlePowerExport`, once per meter credit sequence. Note the meter does increase NAV as a receivable while waiting for settlement (documented gap, finding F2).
