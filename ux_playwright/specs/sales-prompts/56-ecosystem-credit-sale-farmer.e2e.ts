import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Ecosystem credit sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Ecosystem programmes" card on the Market
 * board; an enrolled-field card; an evidence checklist; a credit balance; a
 * clawback alert; an expiry calendar.
 */
const prompt = loadPrompt('sales-prompts/56-ecosystem-credit-sale-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can enroll a field, gather evidence, verify and sell credits without JSON.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Programs desk lists programme records but has no enroll form, evidence checklist, verify step or sale form',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/evidence checklist/i)).toBeVisible();
  });

  test('Evidence gates are visible and stale evidence cannot verify silently.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: evidence rows have no source, date or freshness, and Verify is not gated on stale evidence',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/stale - needs this year's soil test/i),
    ).toBeVisible();
  });

  test('A credit is paid exactly once; the ledger shows which path paid it.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no credit ledger with a payment path per credit or a "paid twice?" guard',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/payment path/i)).toBeVisible();
  });

  test('Clawback debits cash and is explained with the reason and amount.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: clawback appears only as a financial row label; there is no alert with reason, amount, due date or a pay action',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /pay clawback/i }),
    ).toBeVisible();
  });

  test('Expired credits are retired visibly and do not pay.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no expiry calendar or retired-credit row with the amount lost',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/expir/i).first()).toBeVisible();
    await expect(office.getByText(/retired/i).first()).toBeVisible();
  });

  test('The pending value, paid value and NAV treatment are distinguishable.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the desk shows NAV before/after/delta but no pending-versus-paid credit values, so the three are not distinguishable',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/pending - not yet paid/i)).toBeVisible();
  });

  test('Stacking or duplicate claims are blocked with a reason.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no stacked/duplicate claim block is rendered, and the enrollment form that would show it does not exist',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/claimed in another program/i)).toBeVisible();
  });

  test('No program id, credit id or tool name appears on the board, ledger or sale receipt; fields are picked from named lists.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: program records print raw ids in monospace and fields are not offered as named pickers',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Units are always named (carbon credits, lb CO2e, acre-years), the sale quantity is bounded by the verified balance, and the price is engine-derived and read-only.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no credit units, verified-balance bound or read-only engine price is rendered; there is no sale form',
    );
    await startFarm(page);
    await openAction(page, 'eco-credits');
    await expect(page.getByText(/acre-years/i)).toBeVisible();
    await expect(page.getByText(/lb CO2e/i)).toBeVisible();
  });

  test('Pending, paid, expired and clawed-back values are visually and textually distinct; a pending credit is never styled as paid.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no credit ledger with pending/paid/expired/clawed-back status styling',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/clawed back/i)).toBeVisible();
    await expect(office.getByText(/pending/i).first()).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt that reconciles to the ledger row, with "Sell another".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sale receipt and no Sell another action; the generic turn receipt is the only result',
    );
    await startFarm(page);
    await openAction(page, 'eco-credits');
    await expect(
      page.getByRole('button', { name: /sell another/i }),
    ).toBeVisible();
  });

  test('The enrollment and sale flows are keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no enrollment or sale form to keyboard through; only the records desk exists',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /enroll a field/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
