import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Biosecurity and reportable-disease farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Health desk on the farmstead map; a herd
 * header with quarantine, standstill, withdrawal and certificate chips; an
 * arrival lane card; a movement paperwork drawer; a standstill wall; an
 * outbreak investigation card; a depopulation dialog; a biosecurity checklist;
 * suggestion cards and journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/53-biosecurity-disease-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every sale outlet shows the same standstill reason and end date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no standstill wall listing sale, cull, processing, auction and delivery outlets with one shared reason and end date',
    );
    await expect(office.getByRole('region', { name: 'Standstill' })).toBeVisible();
  });

  test('A certificate shows its identity, destination and expiry, and an unreported movement is warned before it happens.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement paperwork drawer - no certificate identity, destination, expiry or unreported-movement warning',
    );
    await expect(office.getByRole('region', { name: 'Movement' })).toBeVisible();
  });

  test('Vaccination is described as risk reduction, never as immunity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no vaccination card describes its effect at all - the word "reduces risk" never appears and no disease-risk state is kept on the herd card',
    );
    await expect(office.getByText(/reduces risk/i)).toBeVisible();
  });

  test('A reportable suspicion freezes the outlets until it is reported, and the order that follows is inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no outbreak investigation card, no report action and no inspectable order with its standstill length',
    );
    await expect(office.getByRole('region', { name: 'Outbreak' })).toBeVisible();
  });

  test('Depopulation shows authorization, head count, indemnity basis and disposal obligation before a typed confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no depopulation dialog - no authorization source, indemnity estimate with basis, disposal obligation or typed confirm',
    );
    await expect(
      office.getByRole('region', { name: 'Depopulation' }),
    ).toBeVisible();
  });

  test('Quarantine and withdrawal are visible on the herd header with days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Herd page' }).click();
    // The herd page really does show the species header and the sale gate...
    await expect(office.getByRole('region', { name: 'Species header' }).first()).toBeVisible();
    await expect(office.getByRole('region', { name: 'Sale gate' })).toBeVisible();
    // ...but no quarantine or withdrawal chip with days is on the header.
    test.fail(
      true,
      'gap: the herd header has no quarantine or withdrawal chip with days remaining - withdrawal clocks only exist inside the Health tab',
    );
    await expect(office.getByRole('region', { name: 'Quarantine' })).toBeVisible();
  });

  test('Any value the engine does not publish - a hidden infection level, a future standstill date - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Herd page' }).click();
    await expect(office.getByRole('region', { name: 'Sale gate' })).toBeVisible();
    test.fail(
      true,
      'gap: the herd surface has no slot for a hidden infection level or a future standstill date, so neither can render an unavailable state',
    );
    await expect(
      office.getByText(/infection level.*(not published|unavailable)/i),
    ).toBeVisible();
  });

  test('Herds, destinations and symptoms are pickers; no raw id or tool name appears on the Health desk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there are no destination or symptom pickers, and herd records are addressed by raw engine id',
    );
    await expect(
      office.getByRole('combobox', { name: /destination/i }),
    ).toBeVisible();
  });

  test('Head is bounded by the herd and defaults to all, and the typed confirmation matches the herd name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no depopulation or sale form with a bounded head stepper defaulting to the whole herd, and no typed herd-name confirmation',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('The depopulation preview shows head, indemnity estimate with basis and disposal obligation before confirm, and the receipt posts the final amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no depopulation preview or receipt exists - indemnity is never estimated or posted',
    );
    await expect(
      office.getByRole('region', { name: 'Depopulation preview' }),
    ).toBeVisible();
  });

  test('A certificate shows its identity, destination, expiry and accepting outlets before issue.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no movement certificate is displayed or issued anywhere, so its identity, destination, expiry and accepting outlets are never shown before issue',
    );
    await expect(
      office.getByText(/accepting outlets/i),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, Escape closes every dialog and returns focus, axe is clean for serious/critical, and a test names the standstill refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Office', exact: true }).focus();
    await page.keyboard.press('Enter');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // Escape does not close the Farm office dialog, and focus never returns.
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: Escape does not close the Farm office dialog (only action dialogs and the shortcut help listen for it), so focus is never returned to the Office button; no standstill refusal exists either',
    );
    await expect(office).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'Office', exact: true }),
    ).toBeFocused();
  });
});
