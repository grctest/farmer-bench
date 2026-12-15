import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Root-crop frost cellar-loss farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Storage desk root-cellar card, the frost
 * night alert, the protection dialog, the lot detail with grade history, and
 * the sale ticket.
 *
 * Analysis (Partially supported): Partially supported. The Night pass really
 * does shrink, regrade and notice unprotected root lots on a sub-zero night,
 * and the Storage desk shows clamp condition, temperature and storability, but
 * no frost alert, exposure estimate, protection dialog or grade history exists
 * in Guided Farm.
 */
const prompt = loadPrompt('environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The cellar card shows each lot's temperature, protection condition, quantity and grade before a cold night.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no root-cellar card with a per-lot frost badge or threshold - clampCondition is not even in the passport input type and appears only as a hint row (lot-quality.ts:380-412; storage-desk.tsx:263)',
    );
    await expect(office.getByText(/clamp/i).first()).toBeVisible();
    await expect(office.getByText(/°C/).first()).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
    await expect(office.getByText(/threshold/i).first()).toBeVisible();
  });

  test('The frost night is shown with a forecast band and an estimated loss per lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no frost-night alert shows a temperature band or an estimated loss percentage per lot - rootFrostExposureLossPct is never projected (crop-quality.ts:469-477)',
    );
    await expect(
      office.getByText(/Tonight .*°C .*\(-?\d+ to -?\d+\)/),
    ).toBeVisible();
    await expect(office.getByText(/estimated loss/i)).toBeVisible();
  });

  test('Protection changes the persisted condition and measurably reduces the settled loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no protection action wired on the lot, so neither the persisted clamp condition nor a reduced settled loss can be observed (storage-desk.tsx:611-625; storage.ts:273-362)',
    );
    await expect(office.getByText(/protection condition/i)).toBeVisible();
    await expect(office.getByText(/settled loss/i)).toBeVisible();
  });

  test('The night applies the loss once and regrades the lot, with the cause in the lot history - never a notice alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no grade history with cause and no applied-once loss line - the lot carries only its current grade and the notice has no before/after or lot link (crop-quality.ts:480-534)',
    );
    await expect(office.getByText(/regraded/i)).toBeVisible();
    await expect(office.getByText(/applied once/i)).toBeVisible();
  });

  test('The regraded lot prices at the lower grade on the sale ticket, and any protected-versus-exposed comparison is honest about whether the engine ran it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no sale ticket attributes a frost regrade, and no protected-versus-exposed comparison states whether the engine ran it (market-depth.tsx:107-213)',
    );
    await expect(office.getByText(/lower grade/i)).toBeVisible();
    await expect(office.getByText(/counterfactual/i)).toBeVisible();
  });

  test('The protection dialog uses a lot picker and a cover-type select; the heat target is bounded in °C, unit-labelled and defaulted to the frost-safe setting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no protection dialog with a lot picker, cover-type select or a bounded heat target in °C - the paid cover cost is fixed at 1,200 cents and only appears after the call (storage.ts:275)',
    );
    await expect(office.getByLabel(/cover type/i)).toBeVisible();
    await expect(office.getByLabel(/heat target/i)).toBeVisible();
    await expect(office.getByText(/°C/).first()).toBeVisible();
  });

  test("The night's loss estimate is visibly distinct from the morning's settled tonnes and grade, and a missing temperature read shows as unavailable, not zero.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no estimate-versus-settled distinction exists, and an unread lot temperature is simply omitted, which reads as safe rather than unknown (lot-quality.ts:449-459)',
    );
    await expect(office.getByText(/temperature not read/i)).toBeVisible();
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('The protection receipt stays in the dialog after confirm, and the deal - loss avoided versus cost - is visible before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no protection receipt exists, and the loss-avoided-versus-cost deal is never shown before Confirm',
    );
    await expect(office.getByText(/loss avoided/i)).toBeVisible();
    await expect(office.getByText(/Protect another lot/i)).toBeVisible();
  });

  test('The lot rows at 360 px do not overflow horizontally, the Protect button is 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no root-lot rows or Protect button exist, so their 360 px layout and axe result cannot be verified',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /protect lot|cover lot/i })).toBeVisible();
  });

  test('A test names the behaviour: covering a clamp before a cold night changes the persisted condition and the settled loss is lower than the unprotected estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: clamp covering does not exist on the lot, so the persisted condition change and the lower settled loss cannot be demonstrated',
    );
    await expect(office.getByText(/settled loss/i)).toBeVisible();
    await expect(office.getByText(/unprotected estimate/i)).toBeVisible();
  });
});
