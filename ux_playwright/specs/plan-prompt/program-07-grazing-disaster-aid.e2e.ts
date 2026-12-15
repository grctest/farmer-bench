import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Grazing disaster aid - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a grazing-loss notice in the inbox when a
 * forage event hits; a comparison strip "Grazing aid vs feed aid" in the
 * program card; a pasture-evidence chip; the claim tracker.
 *
 * Analysis (Partially supported): the engine treats grazing as its own aid
 * kind with its own rate, pool and pasture document, and the Disaster desk
 * shows the event, pool and recovery ledger, but there is no
 * grazing-versus-feed comparison, no pasture-evidence chip, no claim form and
 * no per-source recovery arithmetic.
 */
const prompt = loadPrompt('plan-prompt/program-07-grazing-disaster-aid.md');

/** Open the Farm Office on the Disaster desk this prompt names. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Disaster');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Disaster recovery')).toBeVisible();
  return office;
}

/** Visible buttons shorter than the 44 px target the prompt promises. */
async function shortTargets(scope: Locator): Promise<number[]> {
  return scope.locator('button:visible').evaluateAll((buttons) =>
    buttons
      .map((button) => Math.round(button.getBoundingClientRect().height))
      .filter((height) => height > 0 && height < 44),
  );
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can tell grazing aid apart from feed aid without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // Each aid kind is its own pool row with its own remaining dollars.
    const feed = office.getByText('Feed', { exact: true }).first();
    const grazing = office.getByText('Grazing', { exact: true }).first();
    await expect(feed).toBeVisible();
    await expect(grazing).toBeVisible();
    await expect(office.getByText(/Pool remaining \$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the two kinds are only separate rows in one Aid pools card - no comparison strip shows their event kinds, per-acre rate, pool total or documents side by side, and the $60/acre grazing rate is shown nowhere',
    );
    await expect(office.getByText(/Grazing aid vs feed aid/i)).toBeVisible();
    await expect(office.locator('table').first()).toBeVisible();
  });

  test('A claim requires a real forage event and pasture evidence from the farm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByText(/Documents pasture_records, loss_evidence/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: pasture_records is only a raw mono document id on the event card - there is no filing action and no pasture-evidence panel reading pasture acres or forage condition from the farm',
    );
    await expect(
      office.getByText(/No pasture record supports this loss/i),
    ).toBeVisible();
    await expect(office.getByText(/pasture acres/i)).toBeVisible();
  });

  test('The amount is calculated, never entered.', async ({ page }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/Pool remaining/).first()).toBeVisible();
    expect(
      await office.getByRole('spinbutton').count(),
      'no amount field is offered for typing',
    ).toBe(0);
    test.fail(
      true,
      'gap: no grazing claim form exists, so the engine-computed payment (disaster-aid.ts:328-335) is never shown before filing and the desk never states that the amount is calculated rather than entered',
    );
    await expect(
      office.getByText(/calculated by the program|not entered by you/i),
    ).toBeVisible();
  });

  test('The 30-day notice and 45-day lag are visible at the right moments.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByText(/Documents pasture_records, loss_evidence/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither the 30-day notice window nor the 45-day payment lag is rendered - only an already-filed event prints a notice deadline, and the scheduled grant payment has no due-day surface',
    );
    await expect(office.getByText(/30-day notice/i).first()).toBeVisible();
    await expect(office.getByText(/45[ -]day/i).first()).toBeVisible();
  });

  test('A duplicate claim is refused with a link to the existing one.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/filed event/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine returns ALREADY_FILED (disaster-aid.ts:257-263), but there is no claim action to attempt twice and no link to the existing grazing claim with its status',
    );
    await expect(
      office.getByText(/grazing claim for this event already exists/i),
    ).toBeVisible();
    await expect(
      office.getByRole('link', { name: /existing claim|view claim/i }).first(),
    ).toBeVisible();
  });

  test('The recovery overlap panel prevents double payment with feed aid or insurance.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no recovery-overlap panel exists before filing - the ledger lists one combined "aid" source plus insurance only after a filing (disaster-recovery-view.ts:190-202), so feed aid, grazing aid and insurance are never compared and no remaining-eligible figure is shown',
    );
    await expect(office.getByText(/remaining eligible/i).first()).toBeVisible();
    await expect(
      office.getByText(/after \$.*insurance and \$.*feed aid/i).first(),
    ).toBeVisible();
  });

  test('One payment posts from the grazing pool and survives the year boundary and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Grazing', { exact: true }).first()).toBeVisible();
    await expect(office.getByText(/Pool remaining/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no grazing claim or payment can be made in the guided UI, so there is no grazing-pool receipt, journal line or NAV effect',
    );
    await expect(office.getByText(/other income/i).first()).toBeVisible();
    await expect(office.getByText(/NAV/i).first()).toBeVisible();
  });

  test('Past claims remain inspectable after the event ends.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/filed event/).first()).toBeVisible();
    test.fail(
      true,
      'gap: claims are only counted on the aid row - there is no per-event claim history and the event board drops an event when it expires',
    );
    await expect(office.getByText(/claim history|past claims/i)).toBeVisible();
  });

  test('No raw tool name, JSON, event id or rejection code appears on a player surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    test.fail(
      true,
      'gap: the desk prints raw tool names ("next read: get_disaster_aid_status", "via file_disaster_aid_documents"), mono document ids (pasture_records) and incident ids in the response recap',
    );
    await expect(office.getByText('get_disaster_aid_status')).toHaveCount(0);
    await plainLanguage(page);
  });

  test('The review step shows the event kind, loss day, pasture acres, documents, calculated estimate and remaining eligible amount before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: there is no grazing claim form or review step, so the event kind, loss day, pasture acres, documents, estimate and remaining eligible amount are never restated before a confirm',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(office.getByText(/loss day/i)).toBeVisible();
  });

  test('Filing and payment each end in a receipt stage with a next step, in one shell with the program page and tracker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // Program page and pools share one shell.
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: the shell has no filing receipt, no payment receipt and no tracker, so there is no next step after filing or payment',
    );
    await expect(office.getByText(/view tracker/i)).toBeVisible();
  });

  test('The comparison strip is a real table with headers and collapses to labelled lists at 360 px with no horizontal overflow; targets are 44 px, axe is clean, and a test names the double-recovery cap.', async ({
    page,
  }) => {
    await startFarm(page);
    await openDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no comparison strip at all (so no table, headers or 360 px list mode), no double-recovery cap is shown or named, and the desk buttons measure below the 44 px target',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/double recovery|recovery cap/i).first()).toBeVisible();
    expect(await shortTargets(office)).toEqual([]);
  });

  test('A missing pasture record reads "loss not measured", never 0 acres.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no pasture-record state is rendered at all - the only acres on the desk are filed acres from an existing filing, so a missing record is never labelled and could read as 0',
    );
    await expect(office.getByText(/loss not measured/i)).toBeVisible();
    await expect(office.getByText(/no pasture record/i).first()).toBeVisible();
  });
});
