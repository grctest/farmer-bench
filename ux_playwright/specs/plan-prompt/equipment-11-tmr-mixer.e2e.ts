import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * TMR mixer wagon - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a morning "Feed the herd" card with the
 * current ration, a balance meter, and a one-tap "Mix recommended ration"
 * action; a Ration Builder dialog; a "Feed short" recovery card; a
 * milk-response card the next day.
 *
 * Analysis (Partially supported): mix_tmr is a real engine tool with four
 * component inputs, a machine gate and a persisted ration composition, and the
 * herd Ration card already shows completeness, the missing components, the
 * switch-penalty clock and the mixer-calibration debit - but there is no Ration
 * Builder, balance meter, feed-inventory chips or milk-response card, and the
 * mixing verb exists only in the raw tool list.
 *
 * Results (prompt_results/entity-readiness/equipment/tmr-mixer): overall
 * Partially functional; technical support partially supported and economic
 * result not established; stages 1-4, 6-7 and 9-10 fully functional, 5, 8 and
 * 11 partially functional and 12 not verifiable; findings 0 critical, 1 high,
 * 0 medium, 4 low - the wagon fuel seam dead-ends because the catalog tank is
 * null and refuel refuses the machine (TMR-F01), the TMR top-dress has no
 * health/SCC effect (TMR-F02) and the cold wear multiplier is 4 not 2
 * (TMR-F03).
 */
const prompt = loadPrompt('plan-prompt/equipment-11-tmr-mixer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can build and feed a complete ration without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The herd and its ration card are real, with the feed verb.
    await expect(office.getByText('H-001').first()).toBeVisible();
    const ration = office.getByRole('region', { name: 'Ration' }).first();
    await expect(ration.getByText('Ration', { exact: true }).first()).toBeVisible();
    await expect(
      ration.getByText(
        'No ration recorded yet. Feed this herd or mix a TMR to record one.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 9 Fully functional in the engine (mix consumes the four lots, persists the tmr-ration composition, stamps a 7-day top-dress and evaluateRation returns the completeness multiplier) but the Ration card is read-only - mix_tmr is not a curated action, so no builder exists and a complete ration can never be composed in Guided Farm',
    );
    await expect(ration.getByText(/Ration Builder|Feed the herd/i).first()).toBeVisible();
  });

  test('The balance meter names the missing component and its expected effect before mixing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stage 4 Fully functional in the engine (RATION_INCOMPLETE with outputMultiplier 0.75 substitute / 0.5 empty from the persisted components) but the missing components are named only as text - there is no balance meter and no expected milk/health effect is stated; TMR-F02 notes the top-dress is a flat +10% milk with no health/SCC effect',
    );
    await expect(
      page.getByText(/Missing mineral-mix|3 of 4 components/i).first(),
    ).toBeVisible();
  });

  test('The mix preview shows feed, diesel, hours, cost and expected milk/health delta.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stages 4 and 6 Fully functional in the engine (calibration debit, feed consumption, fuel and wear posting) but no mix preview exists - the generic action dialog previews nothing for mix_tmr, with no feed, diesel, hours, cost per cow or milk/health delta',
    );
    await expect(page.getByText(/cost per cow|milk .* delta/i).first()).toBeVisible();
  });

  test('The next-day milk card compares actual to forecast and links to the mix that caused it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stage 9 Fully functional in the engine (fedTMRUntilDay stamp, 1.1 milk multiplier, dailyMilkKg) but the TMR top-dress is engine-side and never shown - there is no milk-response card, no actual-versus-forecast comparison and no mix log to link back to',
    );
    await expect(page.getByText(/milk response/i).first()).toBeVisible();
  });

  test('A short component queues the job with a restock next step; it never yields a silent partial ration.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stage 5 Partially functional - the engine refuses a short component with INSUFFICIENT_INVENTORY and the missing list before charging fuel, but no ration job exists, so it can neither queue the job nor offer a restock step - the refusal is only shown as an error',
    );
    await expect(page.getByText(/Buy .* mineral|restock/i).first()).toBeVisible();
  });

  test('A forced mix in mud/frozen conditions records the penalty and shows it afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stage 3 Fully functional in the engine (muddy/frozen pad, frozen silage and soaked hay are refused unless trafficOverride, and the override is recorded on the ration lot) but no card reads pad water, pad temperature or frozen silage - there is no condition warning, forced-mix choice or recorded-penalty display',
    );
    await expect(page.getByText(/muddy|frozen pad/i).first()).toBeVisible();
    await expect(page.getByText(/mix anyway/i).first()).toBeVisible();
  });

  test('Feed, cash, hours and condition each change exactly once per mix.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stage 6 Fully functional in the engine (wear charged in cash, hours and condition persisted, once-keyed ledger) but no mix can run from the UI, so no feed, cash, hours or condition change can be reconciled once, and no mix log exists',
    );
    await expect(page.getByText(/mix log|charged once/i).first()).toBeVisible();
  });

  test("The wagon's service, repair, lay-up and resale states are reachable from the same asset page.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Avg condition')).toBeVisible();
    test.fail(
      true,
      'gap: TMR-F01 (High; stage 5 Partially functional) - the TMR mixer is not owned and no asset page offers its dairy role, service, repair, lay-up and resale states together: its catalog capabilities read "construct", and its fuel tank is null so refuel refuses it with POWER_UNIT_REQUIRED while mix_tmr burns from a hardcoded 100 L fallback.',
    );
    await expect(page.getByText(/lay up|reactivate/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or feed id appears in the builder; components are named feeds.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stage 4 persists components from the lots actually consumed, but there is no builder to inspect - the only mixing path is the raw tool list, where feed lots appear as option labels with ids',
    );
    await expect(page.getByText('Ration Builder').first()).toBeVisible();
  });

  test('Each kg stepper is bounded by inventory and batch capacity, unit-labelled, and defaults to the balanced amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stage 5 source-verifies the 2,000 kg/h batch capacity and lot consumption, but there are no kg steppers for ration components, so none can be bounded, labelled or defaulted',
    );
    await expect(
      page.getByRole('spinbutton', { name: /kg per cow/i }),
    ).toBeVisible();
  });

  test('Per-cow cost and batch total are shown together, and the milk/health delta is labelled a forecast before Mix.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: TMR-F02 (Low; stage 9) - no per-cow cost, batch total or forecast-labelled milk/health delta is shown anywhere; the top-dress is a flat +10% milk with no health/SCC effect',
    );
    await expect(page.getByText(/batch total/i).first()).toBeVisible();
  });

  test('A component with unknown stock reads "stock unknown", never as full, and a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: stage 5 bounds component use by the lots actually consumed, but there is no component stock chip in a builder, so unknown stock can never read "stock unknown" instead of looking full',
    );
    await expect(page.getByText(/stock unknown/i).first()).toBeVisible();
  });

  test('Mix is disabled with the missing-component reason visible, and the mix ends in a receipt with a do-another action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: stage 4 source-verifies the missing-component refusal, but there is no Mix control, so it can neither be disabled with a missing-component reason nor end in a receipt with a do-another action',
    );
    await expect(
      page.getByRole('button', { name: /Mix another batch/ }),
    ).toBeVisible();
  });

  test('At 360 px the builder has no horizontal overflow and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: TMR-F01 (High; stage 5 Partially functional) - no ration builder exists, so the only surface to check at 360 px is the Animals desk, and the wagon fuel recovery is a dead end',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /ration builder/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
