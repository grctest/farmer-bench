import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Nitrogen-MRTN steward farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Nitrogen desk on the farmstead map with a
 * field N card, a credit stack, a timing card, an application ticket, an
 * uptake curve and a harvest export receipt; suggestion cards when a test is
 * pending or a timing window closes; journal and inbox lines for every
 * application.
 *
 * Analysis (Partially supported): the nitrogen readout is genuinely deep
 * (MRTN band, rotation credits, sufficiency word, pH and lime, soil pools and
 * daily flux, manure and compost), but it is scattered across the Crop, Manure
 * and Finance desks with no Nitrogen desk, no timing card, no mass-balance
 * table, no unit toggle, and a credit stack that never says which credits were
 * subtracted.
 *
 * Results (prompt_results/agent-readiness-v6/nitrogen-mrtn-steward-farmer):
 * partially functional; findings 1 high, 5 medium, 5 low - the fall-adjusted
 * rate is unreachable and fallPlan is silently discarded (N29-R1), inhibitor
 * use and spring rainfall are caller-trusted (R2), urea volatilization is
 * bypassed when incorporation_planned is omitted (R3), the nitrate credit
 * differs between readout and builder (R4), cover/rye credits are unreachable
 * (R6) and fall timing is not revalidated after booking (R7), plus five low
 * items. Verified: the MRTN bands are 135-160-148 after soybean and 185-218-202
 * after corn, the soybean credit is reported but not subtracted twice, beta
 * uptake shapes have live agronomy callers, and harvest export is pool-capped
 * and mass-conserving.
 */
const prompt = loadPrompt('scenario-prompts/29-nitrogen-mrtn-steward-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each credit is listed with its source and subtracted at most once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    // Engine authority (results stage 2): the band is 135-160-148 after
    // soybean and 185-218-202 after corn, and the soybean credit is embedded
    // in the 148 rather than subtracted a second time.
    const { sessionId } = await createSession(page.request);
    try {
      const afterSoybean = await submitTurn(page.request, sessionId, [
        {
          name: 'get_corn_mrtn_n_rate_band',
          args: { previousCropId: 'soybean' },
        },
      ]);
      expect(afterSoybean.ok).toBe(true);
      expect(JSON.stringify(afterSoybean)).toMatch(/148/);
      const afterCorn = await submitTurn(page.request, sessionId, [
        { name: 'get_corn_mrtn_n_rate_band', args: { previousCropId: 'corn' } },
      ]);
      expect(afterCorn.ok).toBe(true);
      expect(JSON.stringify(afterCorn)).toMatch(/202/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: credits are a single joined line under the field row with no per-source listing and no visible subtraction from the recommended rate; results N29-R4 shows the readout credits an undecayed nitrate while the builder always decays it, N29-R6 shows cover-crop and cereal-rye credits have no production caller, N29-R8 shows the published credit-band constants are unused and alfalfa stand quality is unsupplied, and N29-R9 shows the dry-bean credit is unreachable from both band and harvest',
    );
    await expect(
      office.getByRole('region', { name: /^Credit stack$/ }),
    ).toBeVisible();
    await expect(office.getByText(/reported|subtracted/i).first()).toBeVisible();
  });

  test('Nitrate N and total N are shown separately.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk prints "Soil N" as one figure and a separate kg/ha pool line; nitrate N is never labelled against total N on one card',
    );
    await expect(
      office.getByRole('region', { name: /^Nitrogen pools$/ }),
    ).toBeVisible();
  });

  test('A timing block is explained and offers the next valid window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no timing card shows fall anhydrous, wet-spring retention, split-N windows or a top-dress cutoff, and a blocked apply names no next window; results stage 4 verifies fallAnhydrousAllowed refuses before day 274 or at soil temperature >= 10 C (FALL_ANHYDROUS_MAX_SOIL_TEMP_C) with FALL_N_GATED, wetSpringRetention loses 25% base vs 8% non-fall scaled by precipitation capped at 300 mm (+0.1 inhibitor, clamped 0..1), split-N efficacy is 0.67 / 0.75 / 1.0, and a top-dress cutoff exists - but N29-R2 trusts caller inhibitor/precipitation and N29-R7 never revalidates after booking',
    );
    await expect(
      office.getByRole('region', { name: /^Timing$/ }),
    ).toBeVisible();
    await expect(office.getByText(/day 274|fall anhydrous/i).first()).toBeVisible();
  });

  test('Units are explicit on every number, with no mixed lb/ac and kg/ha.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    // The mix is real today: soil N in lb/ac and pools in kg/ha on one desk.
    await expect(office.getByText(/lb\/ac/).first()).toBeVisible();
    await expect(office.getByText(/kg\/ha/).first()).toBeVisible();
    test.fail(
      true,
      'gap: lb/ac and kg/ha are mixed across the desk (soil N in lb/ac, the nitrogen pool in kg/ha) with no unit toggle and no single unit system',
    );
    await expect(
      office.getByRole('button', { name: /^(lb\/ac|kg\/ha)$/ }),
    ).toBeVisible();
  });

  test('Harvest export is capped by the available pools and appears in the balance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no harvest export receipt shows lb N removed capped by the pools, and no mass balance reconciles applied, uptake, export and losses; results stage 5 verifies settleCropNutrientsAtHarvest caps export by the available pool and returns residues to organic pools from live harvest callers, and nutrientMassBalance validates every flux so an over-draw fails closed with RangeError instead of draining a pool',
    );
    await expect(
      office.getByRole('region', { name: /^Balance$/ }),
    ).toBeVisible();
    await expect(office.getByText(/checks|does not check/i).first()).toBeVisible();
  });

  test('A manure credit is compared with the MRTN readout before stacking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Manure desk shows application records and MMP compliance, but no manure-credit figure is set beside the MRTN readout before stacking',
    );
    await expect(
      office.getByRole('region', { name: /^Manure credit$/ }),
    ).toBeVisible();
  });

  test('When guidance or the final credited rate is not published, the UI says "unavailable" instead of guessing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the MRTN line prints the band and a rate as if final; there is no "unavailable" state for the final credited rate or for missing guidance; results N29-R1 verifies fallNitrogenAssessmentFromState and fallAdjustedLbNPerAcre are always null because no caller passes fallPlan (the schema advertises it and the handler silently discards it), so the fall-adjusted rate cannot be published',
    );
    await expect(office.getByText(/final credited rate/i).first()).toBeVisible();
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('No raw field, product or tool id is shown on the Nitrogen desk; ids live only in the ticket disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Crop desk lists raw field and record ids in the open, with no ticket disclosure hiding them',
    );
    await noEngineIds(page);
  });

  test('Rate, acres and product quantity are bounded, unit-labelled (with one unit system at a time) and defaulted from the band and field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop catalog').first()).toBeVisible();
    test.fail(
      true,
      'gap: no rate, acres or product-quantity control is shown on the desk, and there is no single unit system; the N price is printed per lb while pools are in kg/ha',
    );
    await expect(office.getByText(/recommended range/i).first()).toBeVisible();
  });

  test('The application ticket shows the band, cost and cash before -> after, and ends on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop catalog').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no application ticket on the desk with band, cost and cash before -> after, and the action receipt offers no repeat action',
    );
    await expect(
      office.getByRole('region', { name: /^Application ticket$/ }),
    ).toBeVisible();
  });

  test('The Nitrogen desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field N card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Nitrogen desk and no field N card to return focus to; the Crop desk dialog is the surface checked instead',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /^Field N card$/ }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a field without a soil test renders "no test", never a zero nitrate value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no field N card exists, and the desk never prints "no test" for a field without a soil test - a missing nitrate reading is simply omitted; results stage 3 verifies soilTestResultAvailable gates a delayed test by availableAt (both read tools and the builder filter on it), while nitrogenPlannerViews drops a field entirely when no N value exists, so the honest "no test" state cannot occur',
    );
    await expect(office.getByText(/no test yet/i).first()).toBeVisible();
  });
});
