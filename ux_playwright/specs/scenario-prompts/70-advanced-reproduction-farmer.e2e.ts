import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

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
 *
 * Results (prompt_results/agent-readiness-v6/advanced-reproduction-farmer):
 * partially functional; findings 0 high, 4 medium, 2 low - live timed AI never
 * receives a sire/semen selection (F1), the 8-protocol cap is a lifetime cap
 * (F2), embryo transfer skips breeding readiness (F3), transfers are unbounded
 * and the donor side is unrecorded (F4), donorHerdId survives schema narrowing
 * by accident (F5) and the ET forecast rows clamp to day 365 of the same year
 * (F6).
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
      'gap: F2 (Medium) - there is no protocol card on a breeding board; the one-protocol rule exists only as a PRECONDITION_FAILED refusal and is never stated before booking, and the 8-record cap counts completed protocols for life so a herd exhausts its repeat-breeder path',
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
      'gap: stage 3 is correct engine-side - the Night pass only resolves when now >= monthDayToOrdinal(aiDay, aiYearIndex), not on the next Night - but no AI countdown card exists, and the care wizard still says a protocol "resolves on the next Night" although aiDay = start + 7/10/14',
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
      'gap: stage 5 has pending AI alerts that escalate to high when overdue, but there is no alerts strip or repeat card - a failed AI lands in the generic alert list, its reason is not shown, and the alert tells the player to call a tool name instead of offering "book again" and "check the herd"',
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
      'gap: F3/F4/F5 (Medium, Medium, Low) - there is no transfer sheet; the recipient is not checked for age/condition readiness, transfers are unbounded with no donor-side record (the $2,500 fee and 0.5 base success are engine-owned), and donorHerdId survives schema narrowing only because the description says "herd"',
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
      'gap: stage 6 is functional engine-side (assisted conceptions write the same breeding tuple, so advanceHerdGestation/recordHerdBirth processes them exactly once, with colostrum and donor genetics), but there is no calving handoff card or birth record tied to an assisted conception - calving due is a timeline row only',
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
      'gap: no protocol option exists to be disabled with "will resolve after the year ends"; AR-02 no longer reproduces at booking (aiYearIndex rolls over correctly), so the protocol silently resolves next year, and the ET forecast row still clamps to day 365 of the same year (F6)',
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
      'gap: stage 7 leaves economic viability not established (no 365-day run) and the Animals desk has no reproduction season summary; the season recap has a herd-value row only, so technical support and economic viability are never separated',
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
      'gap: F5 (Low) - there are no protocol or transfer sheets, and the herd is named by its raw id rather than a labelled picker; reproduction only exists as raw action-dialog verbs, and the donor/recipient schema keys are admitted only by accident',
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
      'gap: there is no protocol card - ovsynch (10 days, $320, 1.05 efficacy), presynch (14 days, $260, 1.0) and co_synch (7 days, $380, 1.1) are bare labels in a generic form with no interval, AI day, fee or disabled reason',
    );
    await expect(
      office.getByRole('radio', { name: /ovsynch/i }),
    ).toBeVisible();
    await expect(office.getByText(/10 days|\$320/).first()).toBeVisible();
    await expect(office.getByText(/14 days|\$260/).first()).toBeVisible();
    await expect(office.getByText(/7 days|\$380/).first()).toBeVisible();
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
      'gap: F1 (Medium) - no AI countdown or chance band exists, so there is no exact AI day, no "(estimate)" label and no "not published" band state; the live AI path also never receives a sire/semen selection, so semen SKU is always standard and the nitrogen-tank factor always 1',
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
      'gap: there is no protocol booking or transfer confirm step with a review of fee, date or pair, the one-protocol rule and the chance, and no in-dialog receipt for it; the engine posts the fee double-entry but returns no review of it',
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
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /breeding board/i }),
    ).toBeVisible();
  });
});
