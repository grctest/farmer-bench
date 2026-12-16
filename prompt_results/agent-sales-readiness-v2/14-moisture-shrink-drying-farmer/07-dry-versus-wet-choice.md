# Stage 7 — Dry-versus-wet choice

**Question:** compare the two routes under `--seed 1`; both must settle real cash,
not just print a notice.

## What the source shows

- **Sell wet:** `settle_elevator` deducts scale shrink (paid bushels fall) and a
  drying fee, both in cash. Severe moisture is refused with an enabling
  `manage_storage dry_batch` hint (`elevator.ts#elevatorMoistureDisposition`).
- **Dry first:** `manage_storage action=dry_batch` / the Night dryer runs
  `dryGrainLot`, which posts fuel and commercial fees behind once keys (15,000c
  service via `infrastructure-assets.ts#DRYER_SERVICE_COST_CENTS`), moves
  moisture down and regrades the lot; the later sale then has less shrink/fee
  and a better grade. `estimateDrying` is the preflight. The lot also carries
  `dryingFeePaidCents` so the elevator does not bill drying twice.
- Both routes mutate inventory and cash; neither is notice-only.

## Verdict

**Works.** The trade-off is real and priced. The only asymmetry is informational:
the ticket preview shows per-point moisture discount rather than the exact final
shrink/drying split (F1).

## Evidence

Source-verified: `tools/registry/logistics.ts` (`settle_elevator`),
`engine/drying.ts#dryGrainLot`, `#estimateDrying`,
`engine/infrastructure-assets.ts#DRYER_SERVICE_COST_CENTS`.
