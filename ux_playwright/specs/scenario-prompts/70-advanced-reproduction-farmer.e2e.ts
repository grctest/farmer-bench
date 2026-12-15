import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Advanced-reproduction farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Breeding board; the
 * protocol card; the AI countdown card; the embryo-transfer sheet; the alerts
 * strip; the calving handoff card; the season summary.
 *
 * Analysis (Partially supported): the breeding tab reads open/bred status,
 * calving due and lactation, and sync-protocol and embryo-transfer verbs exist
 * with protocol choices, but there is no breeding board, AI countdown,
 * protocol card with interval/AI day/fee, transfer pair sheet, failure
 * follow-up or season comparison; worse, the care wizard tells the player a
 * protocol resolves "on the next Night" while the engine waits 7/10/14 days.
 */
const prompt = loadPrompt('scenario-prompts/70-advanced-reproduction-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Only one incomplete protocol can exist per herd, and the card says so before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protocol card on a breeding board - the one-protocol rule exists only as an engine refusal and is never stated before booking',
    );
    await expect(
      office.getByRole('region', { name: /protocol card/i }),
    ).toBeVisible();
    await expect(office.getByText(/one protocol/i).first()).toBeVisible();
  });

  test('The AI date is shown exactly, and resolution is never implied to happen the next Night.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    // The lifecycle surface exists, but it carries no AI date or countdown.
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no AI countdown card exists, and the care wizard says a protocol "resolves on the next Night" although the engine sets aiDay = start + 7/10/14 and only resolves when now >= due',
    );
    await expect(
      office.getByRole('region', { name: /AI countdown/i }),
    ).toBeVisible();
    await expect(office.getByText(/Day \d+ · in \d+ days/).first()).toBeVisible();
  });

  test('A failed AI offers a repeat and a check, and the failure is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no alerts strip or repeat card - a failed AI lands in the generic alert list, its reason is not shown, and the alert tells the player to call a tool name instead of offering "book again" and "check the herd"',
    );
    await expect(
      office.getByRole('button', { name: /book again/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /check the herd/i }),
    ).toBeVisible();
  });

  test('Embryo transfer restricts donors and recipients to valid owned herds and records on both.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no transfer sheet - donorHerdId and recipientHerdId have no entity options and the transfer record is written on the recipient only, while the prompt wants it on both herd records',
    );
    await expect(
      office.getByRole('region', { name: /transfer sheet/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('combobox', { name: /donor/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('combobox', { name: /recipient/i }),
    ).toBeVisible();
  });

  test('An assisted conception reaches calving through the same birth record exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no calving handoff card or birth record tied to an assisted conception - calving due is a timeline row only',
    );
    await expect(
      office.getByRole('region', { name: /calving/i }),
    ).toBeVisible();
  });

  test('A year-end protocol that cannot resolve inside the year is labelled as such.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no protocol option exists to be disabled with "will resolve after the year ends"; aiYearIndex silently rolls into the next year',
    );
    await expect(
      office.getByText(/resolve after the year ends/i),
    ).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no reproduction season summary and the season recap has a herd-value row only, so technical support and economic viability are never separated',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or herd id appears on the protocol or transfer sheets; every herd is chosen from a labelled picker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The herd page header leads with the raw herd id in mono.
    await expect(office.getByText('H-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no protocol or transfer sheets, and the herd is named by its raw id rather than a labelled picker; reproduction only exists as raw action-dialog verbs',
    );
    await expect(
      office.getByRole('combobox', { name: /herd/i }),
    ).toBeVisible();
  });

  test('Each protocol option shows its interval, AI day and fee, and a disabled option carries its visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protocol card - ovsynch/presynch/co_synch are bare labels in a generic form with no interval, AI day, fee or disabled reason',
    );
    await expect(
      office.getByRole('radio', { name: /ovsynch/i }),
    ).toBeVisible();
    await expect(office.getByText(/10 days|\$320/).first()).toBeVisible();
  });

  test('The AI day is exact, the chance band is labelled "(estimate)", and an unpublished band reads "not published", never 0%.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no AI countdown or chance band exists, so there is no exact AI day, no "(estimate)" label and no "not published" band state',
    );
    await expect(office.getByText(/\(estimate\)/i)).toBeVisible();
    await expect(office.getByText(/chance not published/i)).toBeVisible();
  });

  test('The confirm step shows fee, date or pair, the one-protocol rule and the chance before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protocol booking or transfer confirm step with a review of fee, date or pair, the one-protocol rule and the chance, and no in-dialog receipt for it',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px both sheets have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the breeding board.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there are no protocol or transfer sheets to measure at 360 px, axe-scan, or close with Escape back to a breeding board',
    );
    await noOverflow360(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /breeding board/i }),
    ).toBeVisible();
  });
});
