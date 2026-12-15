import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Strictly crops-only farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the crop desk (field conditions, harvest
 * readiness, storage, pass planner), the farm board field map, the season
 * wizard (plant -> tend -> harvest -> store -> sell), the grain-sale wizard,
 * the storage desk bin strip, suggestion cards, journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/03-crops-only-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Planting shows the window position, soil-temp gate and insurance deadline before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Crops desk has no planting review that states the window position, soil-temperature gate or insurance deadline',
    );
    await expect(office.getByText(/soil temp|soil temperature/i)).toBeVisible();
    await expect(office.getByText(/insurance deadline/i)).toBeVisible();
  });

  test('A yield loss has a named cause, a magnitude and a suggested response.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows no yield-loss entry with a cause, magnitude and suggested response',
    );
    await expect(office.getByText(/yield loss/i)).toBeVisible();
  });

  test('Harvest previews moisture, shrink, drying cost and storage risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no harvest preview with moisture, shrink, drying cost and storage risk',
    );
    await expect(office.getByText(/shrink/i)).toBeVisible();
    await expect(office.getByText(/drying cost/i)).toBeVisible();
  });

  test('A badly stored lot visibly loses value and the bin card explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the bin strip shows no value loss for a badly stored lot and no explanation on the bin card',
    );
    await expect(office.getByText(/heating|lost value|value lost/i)).toBeVisible();
  });

  test('The sale ticket itemizes every adjustment with estimate versus settled markers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale ticket with per-adjustment estimate and settled markers',
    );
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('A flowering spray near hives shows the hazard before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the spray flow does not show a pollinator hazard for a flowering crop near hives before confirmation',
    );
    await expect(office.getByText(/hive|pollinator|bee/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the crop desk; field, lot and outlet choices are pickers labelled with crop, stage and buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the crop desk does not present field, lot and outlet choices as pickers labelled with crop, stage and buyer',
    );
    await expect(office.getByText(/crop/i).first()).toBeVisible();
  });

  test('Every number (seed rate, fertilizer rate, mm irrigated, moisture, bushels, $/bu) is bounded, unit-labelled and defaulted where safe; a missing reading says "not measured" rather than zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the desk does not publish bounded, unit-labelled crop numbers and shows no "not measured" state for a missing reading',
    );
    await expect(office.getByText(/not measured/i)).toBeVisible();
  });

  test('The sale wizard shows the net and each adjustment before confirm, and every pass or sale ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale wizard net/adjustment preview, and passes and sales end in the generic turn receipt',
    );
    await expect(office.getByText(/net/i).first()).toBeVisible();
  });

  test('With the sale wizard open: axe is clean for serious/critical violations, the keyboard path reaches every field, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the sale wizard is not reachable from a fresh farm, so its keyboard path cannot be completed',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/sale wizard/i)).toBeVisible();
  });

  test('A test names the story: a spray inside the PHI is refused with the interval, and a sale with a moisture discount itemizes that discount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: neither the PHI refusal with its interval nor an itemized moisture discount is rendered on the crop desk',
    );
    await expect(office.getByText(/PHI|pre-harvest interval/i)).toBeVisible();
    await expect(office.getByText(/moisture discount/i)).toBeVisible();
  });
});
