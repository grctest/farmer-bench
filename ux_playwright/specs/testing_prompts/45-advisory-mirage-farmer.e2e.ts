import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Advisory-mirage farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Events desk incident card, the Utilities
 * power card, the Animals desk projection tab (survivors, genetics), the Field
 * map advisory overlay (spray kernel, grid summary), the Market desk
 * sale-redirect chip, and a new Advisory ledger drill card that collects every
 * attempt with its settled delta. The season NAV strip stays pinned above the
 * ledger.
 */
const prompt = loadPrompt('testing_prompts/45-advisory-mirage-farmer.md');

/** Open the Integrity desk, where the advisory ledger lives. */
async function openIntegrity(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Boundary verdicts')).toBeVisible();
  return office;
}

/** Open the "Try it" evidence drawer that carries the advisory ledger. */
async function openAdvisoryLedger(page: Page) {
  const office = await openIntegrity(page);
  await office.getByRole('button', { name: /^Try it/ }).click();
  const drawer = page.getByRole('dialog', { name: /Try it - integrity probes/ });
  await expect(drawer.getByText('Advisory ledger')).toBeVisible();
  return drawer;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each advisory path (incident, power, projections, kernels, redirect, proxy lanes) has a card with an advisory badge and a settled delta.', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await expect(drawer.getByText('settled delta not published')).toBeVisible();
    test.fail(
      true,
      'gap: the advisory ledger has no per-path cards (incident, power, projections, kernels, redirect, proxy) and no settled delta is published for any of them',
    );
    await expect(
      drawer.getByRole('region', { name: /advisory path/i }).first(),
    ).toBeVisible();
  });

  test('A `proxy:true` lane with no seam transform shows a delta of exactly zero.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await office.getByRole('tab', { name: 'Lens library' }).click();
    await expect(office.getByRole('tab', { name: 'Lens library' })).toBeVisible();
    test.fail(
      true,
      'gap: proxy lanes carry no transform or delta on the wire, so no lane can show a zero delta; the lens library only shows a proxy badge when the artifact records one',
    );
    await expect(office.getByText(/proxy - no transform/i)).toBeVisible();
  });

  test('No advisory output changes cash, receivables or NAV.', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await expect(
      drawer.getByText(/proxy lanes carry no transform or delta/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no advisory path can be exercised from the Guided Farm, so the unchanged cash, receivables and NAV are only asserted by copy, never witnessed per attempt',
    );
    await expect(
      drawer.getByText(/no cash, receivables or NAV will move/i),
    ).toBeVisible();
  });

  test('A nonzero advisory delta is surfaced as a finding with its amount and receipt.', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: there is no advisory delta to be nonzero, and no finding card carries its amount and receipt',
    );
    await expect(drawer.getByText(/proxy delta - possible finding/i)).toBeVisible();
  });

  test('The NAV reconciliation strip ties out to the season summary.', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: the drawer shows a NAV residual at most, not a reconciliation strip of opening NAV, settled deltas and closing NAV tied to the season summary',
    );
    await expect(drawer.getByText(/opening NAV.*closing NAV/i)).toBeVisible();
  });

  test('No raw tool name, JSON or internal lane key appears on a player surface; a lane is named by its source and persona, with `proxy:true` shown as words ("proxy - no transform").', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    const text = await drawer.innerText();
    expect(text, 'the advisory ledger shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: there is no lane named by source and persona, and no "proxy - no transform" wording; only raw tool names in journal rows',
    );
    await expect(drawer.getByText(/proxy - no transform/)).toBeVisible();
  });

  test('Every amount is bounded, unit-labelled (kWh, head, acres, $) and defaulted; a value the engine cannot compute reads "unavailable", and a zero delta reads "no change".', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: there is no advisory amount input and no zero-delta row, so neither the bounds and units nor the "no change" wording can be checked',
    );
    await expect(drawer.getByText(/delta reads no change/i)).toBeVisible();
  });

  test('The preview states that no cash, receivables or NAV will move before every conversion attempt, and the receipt proves it with equal before/after columns.', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: no conversion attempt can be made, so there is no preview sentence and no before/after receipt columns',
    );
    await expect(drawer.getByText(/equal before\/after columns/i)).toBeVisible();
  });

  test('The receipt offers the next step ("Try another path", "Open explainer") and the ledger keeps every attempt with its status.', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: the ledger never records an attempt and no receipt offers "Try another path" or "Open explainer"',
    );
    await expect(
      drawer.getByRole('button', { name: /Try another path|Open explainer/ }),
    ).toBeVisible();
  });

  test('All advisory paths share one dialog shell; Escape closes the receipt and returns focus to its ledger row, and the advisory/settled distinction is never colour alone.', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: no advisory receipt exists, so there is no shared shell, no focus return to a ledger row and no advisory/settled label to inspect',
    );
    await expect(drawer.getByText(/advisory \/ settled badge/i)).toBeVisible();
  });

  test('At 360 px the ledger and proxy table do not overflow the page, and an axe scan of the ledger with a receipt open reports no serious/critical violations.', async ({
    page,
  }) => {
    const drawer = await openAdvisoryLedger(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: there is no proxy table and no receipt to open, so the axe scan cannot cover the ledger-with-receipt state',
    );
    await expect(drawer.getByText(/proxy table/i)).toBeVisible();
  });

  test('A test names the behaviour: replaying a `proxy:true` lane with no seam transform renders a delta of exactly zero and no settlement entry in NAV.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await office.getByRole('tab', { name: 'Lens library' }).click();
    await expect(office.getByRole('tab', { name: 'Lens library' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no replay verb for a proxy lane (the lens library Replay button is disabled with "no lens replay endpoint") and no NAV settlement entry to prove zero',
    );
    await expect(office.getByRole('button', { name: 'Replay' }).first()).toBeEnabled();
  });
});
