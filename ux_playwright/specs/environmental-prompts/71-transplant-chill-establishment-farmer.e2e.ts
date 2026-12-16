import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Transplant chill and establishment - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the nursery desk with batch cards, the
 * hand-off dialog with the night forecast, the field stand card and the season
 * recap.
 *
 * Analysis (Partially supported): Partially supported. The Nursery card
 * already shows the seeded night low with its band, a health x night-cold
 * establishment estimate, the frost gate and the warm-window alternative, and
 * the engine consumes a batch exactly once; but the hand-off is the generic
 * action form with a prefilled batch id and no night choice, there is no Hold
 * verb, no in-dialog receipt, and the settled population and warm
 * counterfactual are honestly declared not published.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer):
 * verdict PASS WITH FINDINGS; findings 3 medium, 4 low - TCE-01 the chill
 * resolver ignores the run's persisted climate regime, TCE-02 the factor is
 * disclosed only after the batch is consumed, TCE-03 zoned settlement applies
 * the establishment bonus at 1/100 scale; TCE-04..TCE-07 are low.
 */
const prompt = loadPrompt('environmental-prompts/71-transplant-chill-establishment-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The batch card shows readiness, plugs, night temperature and the window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    // The Nursery card is the batch surface; on an empty nursery it explains
    // itself instead of hiding.
    await expect(
      office.getByText(/No nursery batches raised yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the nursery card has no batch on a starter farm; when a batch exists it shows readiness, plugs, "Tonight" and the window as separate rows rather than one batch card with a night temperature and its band; TCE-02: the chill factor is computed only inside the hand-off after the batch is consumed, so no pre-plant night read is published',
    );
    await expect(office.getByText(/night temperature/i).first()).toBeVisible();
  });

  test('Establishment is derived from the night weather, not a caller-supplied bonus.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/then hand them off on a warm night/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: establishment is shown only as a per-batch gauge labelled "health x night cold"; the hand-off dialog never shows the derivation, so nothing proves the caller cannot supply a bonus; TCE-01: the factor resolves a parallel regime instead of the run\'s persisted climate, and TCE-05: it is stepwise on tMinC only',
    );
    await expect(
      office.getByText(/derived from the night/i),
    ).toBeVisible();
  });

  test('One hand-off consumes one batch exactly once.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no hand-off dialog shows the one batch and its field, and no completed hand-off is kept on the card to prove a batch cannot be planted twice; TCE-06: the engine has no direct one-consumption guard - only the pending planting order makes a double hand-off indirect',
    );
    await expect(office.getByText(/already transplanted/i)).toBeVisible();
  });

  test('The stand population and quality effect appear after hand-off.', async ({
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
      'gap: the stand reconciliation shows population against target only when a transplant credit exists, and there is no quality effect line; TCE-03: on default zoned fields the positive bonus is applied at 1/100 scale, and population reaches yield but not grade',
    );
    await expect(office.getByText(/stand quality effect/i)).toBeVisible();
  });

  test('The recap shows a warm-window counterfactual.', async ({ page }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: the only warm-window comparison is a "Not published" note on the nursery card - the season recap has none, so no warm-window outcome is ever priced; TCE-07: no counterfactual lens exists and a batch is expensed at raising time, never carried in NAV',
    );
    await expect(recap.getByText(/warm window/i)).toBeVisible();
  });

  test('Forecast uncertainty and unpublished values are shown honestly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No nursery batches raised yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no batch exists to carry a night band, so the uncertainty range ("°C (80%)") is never rendered; the card\'s honest not-published notes only appear once a batch is raised; TCE-04: the chill uses regional weather, not the destination field\'s frost pocket',
    );
    await expect(office.getByText(/°C \(\d+%\)/).first()).toBeVisible();
  });

  test('No raw tool name, JSON or batch id appears in the hand-off dialog; batch and field are pickers showing crop, plugs and readiness.', async ({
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
      'gap: there is no hand-off dialog; batch cards print the raw batch id in mono and the button opens a generic tool form, not batch and field pickers',
    );
    await expect(
      office.getByRole('combobox', { name: /batch/i }),
    ).toBeVisible();
  });

  test('The night is chosen from candidate nights with low bands, and the establishment figure is unit-labelled and labelled an estimate.', async ({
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
      'gap: the night is not chosen at all - the hand-off form takes a date field - and the establishment gauge carries no unit-labelled percentage with an estimate label outside an existing batch; TCE-02: the settlement always reads the current clock day, so waiting for a warmer night is advice the dialog cannot act on',
    );
    await expect(office.getByText(/candidate nights/i)).toBeVisible();
  });

  test('The dialog compares tonight with the warm window before Confirm, and the receipt repeats the night low and the settled stand afterwards.', async ({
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
      'gap: the batch card compares tonight with the warm window, but the hand-off dialog does not, and no receipt repeats the night low and the settled stand; TCE-02: the warm window is a read-only line, not a selectable night',
    );
    await expect(office.getByText(/settled stand/i)).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow, Confirm and Hold are 44 px, and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no hand-off dialog to open, no Hold button, and the shared button size is h-8 (32 px), below 44 px',
    );
    const shortTargets = await office
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('button', { name: 'Hold' })).toBeVisible();
  });

  test('A test names the behaviour: a frost night lowers the persisted establishment, one hand-off consumes the batch exactly once, and the stand card shows the factor with the population.', async ({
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
      'gap: no hand-off can be made in the UI, so a frost night cannot lower a persisted establishment and the stand card cannot pair the factor with the population; the engine does apply the factor to population and health (stage 3), but TCE-03 dilutes the bonus on zoned fields',
    );
    await expect(office.getByText(/persisted establishment/i)).toBeVisible();
  });
});
