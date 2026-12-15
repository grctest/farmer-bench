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
      'gap: the Ration card is read-only - mix_tmr is not a curated action, so no builder exists and a complete ration can never be composed in Guided Farm',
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
      'gap: the missing components are named as text, but there is no balance meter and no expected milk/health effect is ever stated',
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
      'gap: no mix preview exists - the generic action dialog previews nothing for mix_tmr, with no feed, diesel, hours, cost per cow or milk/health delta',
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
      'gap: the TMR top-dress stamp is engine-side and never shown - there is no milk-response card, no actual-versus-forecast comparison and no mix log to link back to',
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
      'gap: no ration job exists, so a short component can neither queue the job nor offer a restock step - the engine refusal is only shown as an error',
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
      'gap: pad water, pad temperature and frozen silage are engine arguments no card reads - there is no condition warning, forced-mix choice or recorded penalty',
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
      'gap: no mix can run, so no feed, cash, hours or condition change can be reconciled once, and no mix log exists',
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
      'gap: the TMR mixer is not owned and no asset page offers its dairy role, service, repair, lay-up and resale states together - its catalog capabilities even read "construct".',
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
      'gap: there is no builder to inspect - the only mixing path is the raw tool list, where feed lots appear as option labels with ids',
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
      'gap: there are no kg steppers for ration components, so none can be bounded, labelled or defaulted',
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
      'gap: no per-cow cost, batch total or forecast-labelled milk/health delta is shown anywhere',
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
      'gap: there is no component stock chip in a builder, so unknown stock can never read "stock unknown" instead of looking full',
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
      'gap: there is no Mix control, so it can neither be disabled with a missing-component reason nor end in a receipt with a do-another action',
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
      'gap: no ration builder exists, so the only surface to check at 360 px is the Animals desk',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /ration builder/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
