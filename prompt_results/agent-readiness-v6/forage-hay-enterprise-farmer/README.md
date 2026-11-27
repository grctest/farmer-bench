# Forage and hay enterprise farmer — agent readiness v6

One overall verdict: **Partially functional**.

The single `manage_forage` tool exposes schedule/test/budget/status with published crop and storage bands; mow/rake/bale work orders, Night curing/spoilage, delayed lab results, home-feed budgets and `sell_forage` are wired. One current economics defect remains: `sell_forage` takes the crop id used for certification premium from the caller instead of the persisted lot provenance. No runtime success is claimed.

## Technical support

**Partially functional.** `forageToolEntries` is registered once, `advanceForageNight` has a live caller in `labor-system.ts`, bale completion creates a provenance lot plus an ordinary `hay` inventory lot, and `sell_forage` is a distinct outlet with catalog pricing, RFV and lien/wet-bale gates. Prior status-observability finding is remediated.

## Economic result

**Not verifiable, with caller-declared premium identity.** RFV adjustment and catalog price are engine-derived, but the certification crop id is caller-controlled (F23-01), so premium can be selected without lot provenance. No fixed-seed run was executed; reference baseline is unprofitable on seeds 1-3 (committed-artifact).

## Scope

Hay/forage production, storage, testing, feeding and sale only; dairy/beef-for-sale and grain marketing out of scope.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Labels used: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 1, Medium 0, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Fully functional |
| 3 Cutting and curing | [stage-3-cutting-and-curing.md](stage-3-cutting-and-curing.md) | Fully functional |
| 4 Baling and storage | [stage-4-baling-and-storage.md](stage-4-baling-and-storage.md) | Fully functional |
| 5 Budget, labs and use | [stage-5-budget-labs-and-use.md](stage-5-budget-labs-and-use.md) | Fully functional |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | Partially functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F23-01 (High):** `sell_forage` derives `cropId` from caller `cropId`/`crop` (default `alfalfa`) and passes it to `resolveCertificationSale`, which filters active certifications by `certificationCoversCrop`. The inventory lot already carries persisted provenance at `storageQuality.cropId`, but the handler ignores it, so a seller can claim a crop with a richer active certification premium on a lot of another crop.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
