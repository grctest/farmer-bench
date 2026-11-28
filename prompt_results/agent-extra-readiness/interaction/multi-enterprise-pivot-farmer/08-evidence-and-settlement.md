# Stage 8 — Evidence and settlement

**Status: PARTIAL.** Domain growth and plan re-baseline are observable; land and
capability coverage are not. *Evidence: runtime-probed + source-verified.*

Seed-1 probe evidence: `activeDomains` grew from
`[farm, livestock, machinery, storage]` to
`[farm, livestock, apiary, bees, machinery, storage]` after `manage_bees establish`;
`buy_machine` succeeded; `buy_land` returned INSUFFICIENT_FUNDS with no domain change;
capability rows stayed at seven (no bees/farm); plan re-baseline returned revision 1.
Session systems come from `standardSystemNames` and do not read domains. *runtime-probed.*

Settlement is real: purchases post cash/ledger effects and plans persist. The pivot is not
cosmetic, but "land grows active domains" and "every active domain has a capability row"
are not satisfied on the live path.
