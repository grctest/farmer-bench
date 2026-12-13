# Findings and fixes - `skid_loader`

No source, tests, catalogs, configuration or `lat.md/` were modified.

## SKL-F01 - Medium - Configure accepts an unowned catalog attachment

- **Where**: `src/farmbench/tools/registry/machinery-configure.ts` (`configure_machine` attachment resolution: a fleet machine ID is resolved, otherwise the bare catalog ID is accepted and passed to `checkMachineConfigure`).
- **What**: `skid_loader_bucket`, `skid_loader_blade` and `skid_loader_forks` are priced catalog machines (150,000 / 180,000 / 165,000 c), but a caller can configure any of them without owning one, paying only the 0.5 h switch. The suitability and overload gates are real; the ownership gate is absent.
- **Why it matters**: the attachment is a material capability (grade vs dig vs lift) and the catalog treats it as an asset. Free selection makes the extra capital line optional.
- **Fix**: in the configure handler, when `attachmentArg` is not a delivered fleet machine and not already persisted on this machine, refuse with `IMPLEMENT_INCOMPATIBLE` and `enablingTool: buy_machine` (or post the catalog price as a purchase). Keep the switch-time charge.
- **Regression**: positive - configuring `skid_loader_blade` with no owned blade is refused and no state changes; negative - an owned, delivered blade configures normally and a `grade` order then binds.

## SKL-F02 - Low - Cold-season wear multiplier is 4, not 2

- **Where**: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
- **Fix**: update prompt/lat wording if 4 is intended, or change the constant if 2 is.
- **Regression**: positive - a freezing pass wears 8x a warm pass; negative - warm wear stays at 0.5.

## SKL-F03 - Low - No hard six-exposure annual cap

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- **Fix**: gate the charge on `coldExposureCount < 6` per year, or document attenuation as intended.
- **Regression**: positive - the seventh exposure charges zero; negative - the first charges the full loss.

## SKL-F04 - Low - `applyMachineLayUp` request branch unreachable

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`const automatic = true`).
- **Fix**: make `automatic` a real predicate or delete the dead branch/notice.
- **Regression**: positive - with automatic lay-up disabled, requested units lay up and others notice; negative - default unchanged.
