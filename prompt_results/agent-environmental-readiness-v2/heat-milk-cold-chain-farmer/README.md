# Heat–milk cold-chain farmer — audit index (re-run)

## Scope and evidence basis

Re-run of prompt 26 against current source at commit `b22a8a34` (working tree clean for this folder). The lens is narrow: ambient heat warms the bulk tank, forces graded milk dumps, and cuts saleable milk and quality across one fixed-seed 365-day season. Home life, succession, winter rationing and marketing strategy are out of scope.

**Evidence labels used throughout this folder**

- `source-verified` — claim checked by direct read of current `src/farmbench/...` symbol and line.
- `committed-artifact` — claim checked against `lat.md` remediation docs or `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — a fixed-seed dispatcher/lifecycle probe was executed. **None were re-executed in this re-run**; no live model provider was invoked.

## Verdict

The cold chain is **live and consequential**, not cosmetic. Ambient heat reaches the tank tick, the dump share is graded, dump notices now fire for a warm tank without a cooler-failure event, and milk revenue is reduced at settlement. The paired counterfactual for this exact persona is committed. Five residual gaps remain: one cannot end a cooler failure, one cross-projection disagreement, and three low-severity discoverability/calibration items.

**Current open finding count: 5** (2 MEDIUM, 3 LOW). See `findings-and-fixes.md`.

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Tank temp, cooler state and graded dump share surface in `buildObservation`; `get_herd_status` still reports a binary dump share. |
| 2. Tank warming | [stage-2-tank-warming.md](stage-2-tank-warming.md) | `runWx.tMaxC → dairyTankTick.ambientC` is wired through the nightly pass. Works. |
| 3. Dump decisions | [stage-3-dump-decisions.md](stage-3-dump-decisions.md) | Graded dump and real milk removal work; WARM_TANK alert fixed. No enabling tool on the sale-time full-dump rejection. |
| 4. Quality | [stage-4-quality.md](stage-4-quality.md) | Two authoritative discount paths (grade label vs spoilage/dump multiplier); needs documentation, not a code fix. |
| 5. Mitigation | [stage-5-mitigation.md](stage-5-mitigation.md) | `cool_tank`, `bind_tank`, `service_cooler` mutate real state; none ends the cooler-failure event, and service is all-or-nothing. |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Dumped and spoiled milk cut payable cash through one `sellLivestockProduct` path. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired `cold-chain` vs `broken-chain` lens exists; fixed-seed year rewards protection. |

## Previously reported, now fixed

- **WARM_TANK alert was dead code (was HIGH).** `observe-alerts.ts:1317-1326` now passes `dumpShare: tankDumpShare(herd.tankTempC ?? 3)` and guards only `if (dump !== null)`; `dairy-operations.ts:385-393` raises `WARM_TANK` for a warm, non-failed tank. `source-verified`.
- **No published cold-chain profit counterfactual (was MEDIUM).** The persona lens `heat-milk-cold-chain-farmer` is present in `lifecycle-drivers-environmental.ts:823` and in `docs/reference/scripted-year-baseline.json`. `committed-artifact` + `source-verified`.
- **Dairy alerts lacked a next-step tool (partial).** `salesAlertEnablingTool` (`observe-alerts.ts:2341`) maps `dairy:` alerts to `manage_livestock` and is applied at `observe-views.ts:2969`. `source-verified`.

Ranked findings and exact symbol-level fixes: [findings-and-fixes.md](findings-and-fixes.md).
