# Stage 4 — Leasing (v4)

**Works.** Fixed/flex/crop-share/pasture leases rent, notice, renew and settle through real seams (`src/farmbench/engine/lease-engine.ts:216,871,1011`), and notice/renewal deadlines are published (`src/farmbench/engine/observe-alerts.ts:406-421`). **Fixed since v3:** the flex-lease trigger inputs now persist as `cropshare_<id>_triggerCents`/`_bonusSharePct` (`src/farmbench/tools/registry/leases.ts:792-797`) and are consumed by `settleDueCropShare` at Night (`src/farmbench/engine/lease-engine.ts:926-936`), so the ledger posting matches the quoted bonus (NEW-1).

**Residual.** `negotiate_lease` (`src/farmbench/tools/registry/community.ts`) still edits only `annualRentCents`, not installments/parcel rent (LE-10 residual). Source-verified, runtime not re-probed.
