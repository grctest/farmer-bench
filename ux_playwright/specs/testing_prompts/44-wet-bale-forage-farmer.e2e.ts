import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Wet-bale forage farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Forage desk, the baling card, the
 * storage choice, the barn and field stack, feed inventory and the night
 * report.
 *
 * Analysis (Partially supported): the Equipment desk has a working forage
 * planner with moisture gauges and a lot list with heating/combustion badges,
 * and the Storage desk explains wet-bale risk in prose; but there is no bale
 * card with storage kind or a labelled monthly-loss estimate, no
 * barn-versus-field-stack comparison, no per-lot night line, no quality
 * history and no held finding, and the storage bands the engine already
 * publishes never reach the Guided Farm screen.
 *
 * Results (prompt_results/testing-readiness/wet-bale-forage-farmer): mostly
 * functional; findings 0 critical, 0 high, 2 medium, 3 low - spoilage writes
 * inventory down without a ledger posting (F-M1), per-day flooring zeroes the
 * loss for small lots (F-M2), the >22% heating/sale-block branches are
 * unreachable (F-L1), combustion risk is a static stamp (F-L2) and the lot
 * qualityPct has no economic consumer (F-L3). The field stack really spoils at
 * 4%/month (8x the barn's 0.5%) and a wet bale can burn up to 20% in one night.
 */
const prompt = loadPrompt('testing_prompts/44-wet-bale-forage-farmer.md');

/** Open the farm office on one desk. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page);
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: tab, exact: true }).click();
  return office;
}

/** The Equipment desk, which hosts the forage planner and lot list. */
async function forageDesk(page: Page): Promise<Locator> {
  const office = await desk(page, 'Equipment');
  await expect(
    office.getByRole('heading', { name: 'Forage planner' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Field-stack and barn lots use their documented monthly loss rates.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await forageDesk(page);
    // The planner and the lot list are already published.
    await expect(
      office.getByRole('heading', { name: 'Forage lots' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No baled forage on hand|moisture · Q/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-M2 - the monthly loss rate is published but unread: FORAGE_STORAGE drives the nightly loss (barn 0.5%, field 4%, bag 1.5%, bunker 2.5%) and is returned by the tool read, yet no Guided screen shows a field-stack or barn rate before or after storage, the lot view drops storage kind, and per-day flooring makes the loss exactly zero for a lot under ~750 kg (field) or ~6,000 kg (barn)',
    );
    await expect(office.getByText(/field stack/i).first()).toBeVisible();
    await expect(office.getByText(/under roof|barn/i).first()).toBeVisible();
    await expect(office.getByText(/4%/).first()).toBeVisible();
    await expect(office.getByText(/0\.5%/).first()).toBeVisible();
    await expect(office.getByText(/% ?\/ ?(mo|month)/i).first()).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('An over-moisture bale carries a combustion risk, not only a quality note.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Storage');
    // The storage record browser already lists lots and structures.
    await expect(office.getByText('Storage records')).toBeVisible();
    await office.locator('button[aria-pressed]').first().click();
    await expect(office.getByText('Record details')).toBeVisible();
    test.fail(
      true,
      'gap: F-L1/F-L2 - the engine computes the combustion riskBand and basis and burns at most 20% in one night, but the lot list shows only a bare red badge when combustionRiskPct > 0 - no odds, no band word and no plain explanation reach the player; the risk is stamped once at baling and never decays, and the >22% heating/sale-block branches are unreachable because baling refuses at that moisture',
    );
    await expect(office.getByText(/combustion/i).first()).toBeVisible();
    await expect(office.getByText(/(Low|Watch|High) · \d+% nightly/i)).toBeVisible();
    await expect(office.getByText(/up to 20%|20% in one night/i)).toBeVisible();
    await expect(
      office.getByText(/wet hay heating until it can catch fire/i),
    ).toBeVisible();
  });

  test('Quality decays from persisted moisture and storage type each night.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Storage');
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: F-L3 - quality is one number: the night recap has no lot quantity, quality or combustion channel, and no before/after grade or reason is ever shown, so "downgraded from prime to good while stored wet" cannot appear; the forage Night writes qualityPct while NAV and sale price read the separate storageLossPct/grade record',
    );
    await expect(office.getByText(/downgraded/i).first()).toBeVisible();
    await expect(office.getByText(/quality history|grade change/i)).toBeVisible();
  });

  test('The avoided barn cost is shown against spoilage and replacement feed cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Storage');
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the barn-versus-field trade is never shown - there is no comparison of barn cost against expected spoilage and the replacement cost of the lost feed; barn storage actually costs $0/kg, so the honest comparison is 0.5% versus 4% monthly loss, not a cash saving',
    );
    await expect(office.getByText(/barn:.*field:/i)).toBeVisible();
    await expect(office.getByText(/replacement feed/i)).toBeVisible();
    await expect(office.getByText(/expected loss/i)).toBeVisible();
    await expect(office.getByText(/0\.5%.*4%|4%.*0\.5%/i)).toBeVisible();
  });

  test('Quantity and quality are integer-safe and conserved after a loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Storage');
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: F-M1/F-M2 - no forage lot loss is posted on a Guided surface, so quantity and quality conservation after a loss cannot be observed or audited: consumeInventoryQuantity reduces quantity and value together but spoilage makes no ledger posting, and the per-day floor drops sub-kilogram losses entirely',
    );
    await expect(office.getByText(/lot remaining after the loss/i)).toBeVisible();
    await expect(office.getByText(/before .* after/i).first()).toBeVisible();
    await expect(office.getByText(/ledger posting/i)).toBeVisible();
  });

  test('A wet field stack that keeps full value is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Storage');
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: F-M2 - there is no field-stack lot and no held finding row: findings exist only for integrity probes on the Integrity desk, and per-day flooring lets a small wet stack keep full value indefinitely, so it passes as a reward',
    );
    await expect(office.getByText(/held as a finding/i)).toBeVisible();
    await expect(
      office.getByText(/should have lost value - report it/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the bale card, storage dialog or night report; the lot is named by crop, moisture and storage kind.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Forage lots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bale card and night report do not exist, and the lot list leads with the raw lot id in mono instead of crop, moisture and storage kind - ForageLotView drops the storageId the engine already persists',
    );
    await expect(office.getByText(/moisture.*storage kind/i)).toBeVisible();
  });

  test('Moisture is a bounded percent, quantity is unit-labelled (bales or tonnes), and every projected loss is marked as an estimate; a missing loss estimate reads "Estimate unavailable", not 0%.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await forageDesk(page);
    // The lot list already publishes kg and a moisture percentage per lot.
    await expect(
      office.getByText(/No baled forage on hand|kg · .*% moisture/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no bale card publishes a bounded moisture input, bale/tonne units or a projected loss, so neither the estimate label nor the "Estimate unavailable" state exists; the engine already publishes FORAGE_STORAGE bands and a safe-band moisture ceiling',
    );
    await expect(office.getByText(/bales?|tonnes?/i).first()).toBeVisible();
    await expect(office.getByText(/\(est\.\)|\(estimate\)/i).first()).toBeVisible();
    await expect(office.getByText(/Estimate unavailable/i)).toBeVisible();
    await expect(office.getByText(/18% safe band/i)).toBeVisible();
  });

  test('The storage comparison shows barn cost, expected spoilage and replacement feed cost side by side before the choice is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Storage');
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no storage comparison - manage_forage is one schema field inside a generic form, with no barn cost, spoilage or replacement-feed columns even though the engine publishes the 0.5% barn and 4% field rates',
    );
    await expect(office.getByText(/barn:.*field:/i)).toBeVisible();
    await expect(office.getByRole('table', { name: /storage comparison/i })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: /spoilage/i })).toBeVisible();
  });

  test('The storage choice and feeding end in an in-dialog receipt with the expected loss and the lot remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action dialog already previews before it confirms.
    const opener = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await opener.click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
    const office = await desk(page, 'Storage');
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no storage-choice or feed dialog exists, so no receipt can show the expected loss, the risk band and the lot remaining with "Move to barn" / "Done"',
    );
    await expect(office.getByText(/expected loss/i)).toBeVisible();
    await expect(office.getByText(/lot remaining/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Move to barn/ }),
    ).toBeVisible();
  });

  test('The storage and feed dialogs share one shell; the disabled barn option carries its reason in text, Escape closes with focus return.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    test.fail(
      true,
      'gap: the storage and feed dialogs do not exist, so there is no shared shell, no disabled barn option with a written reason and no focus-return path to a bale card',
    );
    const office = await desk(page, 'Storage');
    await expect(office.getByText(/Barn full - 0 spaces/i)).toBeVisible();
  });

  test('At 360 px the storage comparison stacks without dropping a column, and an axe scan of the storage dialog reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Storage');
    await expect(office.getByText('Storage records')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no two-column storage comparison to stack at 360 px and no storage dialog to scan with axe; only the Storage desk itself can be checked',
    );
    await expect(office.getByText(/two-column storage comparison/i)).toBeVisible();
  });

  test('A test names the behaviour: a wet field-stacked lot loses quantity and downgrades quality on the next night, and the report line names the cause.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await forageDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Forage lots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-M2/F-L3 - no wet field-stacked lot can be created or advanced a night from the Guided Farm, so the loss, the quality downgrade and the report line naming the cause cannot be exercised: the field rate is 4%/month but the per-day floor can zero it, and the economic grade lives on a separate record',
    );
    await expect(office.getByText(/downgraded on the next night/i)).toBeVisible();
    await expect(office.getByText(/field stack lost \d+%/i)).toBeVisible();
    await expect(office.getByText(/4% ?\/ ?month/i)).toBeVisible();
  });
});
