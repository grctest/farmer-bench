import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Silo-heating warm-wet-grain farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Bin card on the Crop desk, the Night
 * alert in the inbox ("Bin 2 heated overnight: 3.4 bu lost"), the Aeration
 * card, the Dryer batch card, and a season summary line for heating losses.
 *
 * Analysis (Partially supported): Partially supported. The engine already
 * prices nightly heating loss with an itemised notice, publishes grain-versus-
 * oilseed thresholds internally, and offers aeration and drying through
 * `manage_storage`, but the dashboard shows only risk flags and raw hours - no
 * threshold, no equilibrium preview, no projected flag and no season
 * reconciliation.
 */
const prompt = loadPrompt('environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The Bin card shows moisture, temperature, ambient conditions, wet hours and the heating flag before the Night pass, with the threshold in force named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const binsCard = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Bins & dryer' });
    await expect(binsCard.getByText('Storage lots and holding risk.')).toBeVisible();
    await expect(binsCard.getByText('L-001')).toBeVisible();
    // The lot detail publishes the heating gate in words, not a bare badge.
    const recordsCard = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Storage records' });
    await recordsCard.getByRole('button', { name: /L-001/ }).first().click();
    await expect(office.getByText('Silo-heating gate: clear.')).toBeVisible();
    test.fail(
      true,
      'gap: the bin strip shows a moisture percent and a heating badge only - no grain temperature, ambient conditions, wet hours or named threshold in force',
    );
    await expect(binsCard.getByText(/threshold in force/i)).toBeVisible();
    await expect(binsCard.getByText(/grain threshold/i)).toBeVisible();
  });

  test('The oilseed threshold is shown distinctly for oilseed lots, and a grain lot never displays the oilseed line as if it applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no threshold is displayed at all, so the lower oilseed line is never shown distinctly from the grain threshold',
    );
    await expect(office.getByText(/oilseed threshold/i)).toBeVisible();
  });

  test('The nightly loss is posted as itemised bushels with a reason, once per affected night.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the Night pass posts no itemised bushel loss with a reason - the storage desk only carries a heating risk badge and a wet-holding flag, and the wet-holding spoilage notice is a bare number',
    );
    await expect(office.getByText(/\d+(\.\d+)? bu lost/i)).toBeVisible();
  });

  test("Aeration previews whether tonight's air can help, and the settled flag state is posted afterwards.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: there is no Aeration card at all - nothing previews whether tonight's air can help or posts the settled flag state",
    );
    await expect(office.getByText(/will not help/i)).toBeVisible();
  });

  test('The season summary reconciles heating losses against aeration and drying costs.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('region', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no heating-loss line and no aeration or drying spend to reconcile it against',
    );
    await expect(recap.getByText(/heating loss/i)).toBeVisible();
  });

  test('Where the engine does not publish a value (for example a live threshold for a mixed lot), the card shows an honest "not available" rather than a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: unpublished bin values are omitted from the bin chip entirely instead of rendered as an explicit "not available" state',
    );
    await expect(
      office.getByText(/threshold not available|not available.*threshold/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or bin id appears in the aeration dialog; bins and lots are pickers that show crop, moisture and flag.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no aeration dialog; bins are listed by raw lot id and structure id with crop and moisture, and no flag word is offered as a picker label',
    );
    await expect(page.getByRole('dialog', { name: /aeration/i })).toBeVisible();
  });

  test("Fan hours are bounded, unit-labelled and defaulted from tonight's equilibrium; moisture, temperature and bushels each carry units.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: no fan-hours input exists, and the bin strip carries moisture only - temperature and bushels have no unit-labelled readout",
    );
    await expect(office.getByText(/fan hours/i)).toBeVisible();
  });

  test('The preview shows the projected flag, hours and cost before Confirm, and the receipt shows the settled flag and moisture afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no aeration preview with a projected flag, hours and cost, and no receipt with the settled flag and moisture',
    );
    await expect(office.getByText(/projected flag/i)).toBeVisible();
  });

  test('The projected flag is visually distinct from the current flag; a missing sensor read shows as unavailable, not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only a single heating badge exists - there is no projected flag beside the current one, and a missing moisture read simply disappears from the chip',
    );
    await expect(office.getByText(/projected flag/i)).toBeVisible();
    await expect(office.getByText(/not read/i)).toBeVisible();
  });

  test('At 360 px the Bin card chips wrap with no horizontal overflow, targets are 44 px, and axe is clean with the aeration dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no aeration dialog exists to open, and the shared button size is h-8 (32 px), below the 44 px target',
    );
    const shortTargets = await office
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('dialog', { name: /aeration/i })).toBeVisible();
  });

  test('A test names the behaviour: aeration on a humid night previews "will not help", the flag state settles honestly, and the Night loss is itemised once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no aeration preview exists to say "will not help", no settled flag state is posted, and no Night loss is itemised',
    );
    await expect(office.getByText(/will not help/i)).toBeVisible();
  });
});
