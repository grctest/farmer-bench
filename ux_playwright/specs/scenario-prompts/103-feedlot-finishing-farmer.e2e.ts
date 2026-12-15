import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Feedlot finishing farmer (bought-in feeders only) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card and a Feedlot screen with
 * Pens, Feed, Health, Sell and History tabs; a pen card with head, average
 * weight, days on feed and gain; suggestion cards ("Pen 3 is ready to sell -
 * 612 kg average"); journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/103-feedlot-finishing-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A purchased feeder shows its age, opening weight and pen before the truck arrives.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Feedlot pens screen, so a feeder purchase cannot preview its age, opening weight or destination pen before the truck arrives',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/opening weight/i)).toBeVisible();
  });

  test('An incomplete ration is rejected with the missing component named.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Animals desk only reads an existing ration; there is no Feedlot ration builder that can reject an incomplete mix and name the missing component',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/missing component/i)).toBeVisible();
  });

  test('A ration switch shows the transition days and expected gain dip before confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no ration switch preview exists; the Animals desk only notes a production dip after a switch, with no expected gain dip shown before confirmation',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/expected gain/i)).toBeVisible();
  });

  test('The sale gate checks withdrawal, movement certificate and standstill, and names each hold.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Feedlot sell dialog and its gate checklist do not exist; the herd sale text mentions a movement certificate but no gate names each hold',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/gate checklist/i)).toBeVisible();
  });

  test('Liveweight, dressing percentage and carcass weight are separate on the ticket.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Feedlot sale ticket, so liveweight, dressing percentage and carcass weight are not shown as separate lines',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/dressing percentage/i)).toBeVisible();
  });

  test('A calving event in a finishing pen is surfaced as an anomaly, never hidden.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no Feedlot pen exists to detect a calving event, and no anomaly card or batch recap surfaces one',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/anomaly/i)).toBeVisible();
  });

  test('A second batch can be started and its invariants and NAV hold.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no pen close-out or batch cycle in the UI, so a second batch cannot be started or checked against NAV',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/start the next batch/i)).toBeVisible();
  });

  test('No tool name, JSON or raw animal id on the pen card, the ration builder or the sale dialog; a treated animal reads "Ear tag 4121 - lame" from a picker.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Feedlot pen card, ration builder and sale dialog do not exist, and the Animals desk still prints tool names and raw ids',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Ear tag 4121/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: head within pen capacity, kg/head/day within the ration band, kg, $/cwt and days, with the current phase defaulted.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no Feedlot pen, ration or sale controls exist to bound head, kg/head/day, $/cwt or to default the ration phase',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/kg\/head\/day/i)).toBeVisible();
  });

  test('The deal is visible before commitment: ration cost and expected gain dip, or head, grade, fees, gate and net, before confirming.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no Feedlot ration or sale preview exists; the action dialog never shows ration cost with a gain dip or the sale gate with net before confirming',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/expected gain/i)).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt and the pen close-out, and every tool uses one shell.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Feedlot sale receipt or pen close-out; only the generic action-dialog receipt exists',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/pen close-out/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is serious/critical clean on the Feedlot tabs and their dialogs; a test names that an incomplete ration cannot reach Review.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Feedlot tabs and their dialogs do not exist, so 360 px, axe and the incomplete-ration Review block cannot be exercised on them',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: 'Feedlot' })).toBeVisible();
  });
});
