import assert from 'node:assert/strict'
import { mkdir, access, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'

const dir = process.env.EVIDENCE_DIR || path.join('.evidence', randomUUID())
await mkdir(dir, { recursive: true })
const executablePath = process.env.CHROMIUM_PATH
let browser, server, context

try {
  await access('dist/index.html')
  browser = await chromium.launch({ executablePath })
  server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
  context = await browser.newContext({ locale: 'es-MX', viewport: { width: 1440, height: 1000 } })
  await context.tracing.start({ screenshots: true, snapshots: true })
  const page = await context.newPage()
  const base = 'http://127.0.0.1:' + server.httpServer.address().port
  const errors = []
  const events = []
  const pending = []
  page.on('pageerror', (err) => errors.push(err.name + ': ' + err.message))
  page.on('console', (msg) => {
    pending.push(
      (async () => {
        const data = await msg.args()[0]?.jsonValue()
        if (data?.event) events.push(data)
        if (msg.type() === 'error' && data?.event !== 'adapter.failed') errors.push('console.error')
      })(),
    )
  })

  const nav = page.getByRole('navigation', { name: 'Principal' })
  const heading = (name) => page.locator('h1').filter({ hasText: name })
  const cards = page.locator('.creator-card')
  const assertFits = async () =>
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      'horizontal overflow',
    )
  async function shot(name, fullPage = true) {
    const tag = await page.addStyleTag({ content: '.site-header{position:static!important}' })
    await page.screenshot({ path: path.join(dir, name), fullPage })
    await tag.evaluate((element) => element.remove())
  }
  async function switchRole(name) {
    await page.getByLabel('Cambiar rol de demostración').click()
    await page.locator('.role-menu').getByRole('button', { name: new RegExp(name) }).click()
  }
  async function go(hash) {
    await page.goto(base + '/#' + hash)
  }

  await page.goto(base + '/#/explore')
  await page.locator('h2').filter({ hasText: 'Creadores para tu próximo encargo' }).waitFor()
  assert.equal(await cards.count(), 10)
  await Promise.all(
    (await page.locator('main img').all()).map((img) => img.evaluate((el) => el.decode())),
  )
  await shot('01-explorar.png')

  const toolbar = page.locator('.catalog-toolbar')
  await toolbar.getByRole('button', { name: 'Cosplay', exact: true }).click()
  assert.equal(await cards.count(), 3)
  await page.getByLabel('Buscar en el directorio').fill('madrid')
  assert.equal(await cards.count(), 1)
  await page.getByText('Solo con cupo', { exact: true }).click()
  assert.equal(await cards.count(), 1)
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  assert.equal(await cards.count(), 10)
  await page.getByLabel('Presupuesto máximo').selectOption('low')
  assert.equal(await cards.count(), 4)
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await page.getByLabel('Buscar en el directorio').fill('mexico')
  assert.equal(await cards.count(), 3)
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await page.getByRole('button', { name: 'Guardar Estudio Lumbre' }).click()
  assert.equal(await page.getByRole('button', { name: 'Quitar de guardados Estudio Lumbre' }).count(), 1)

  await page.getByRole('link', { name: 'Ver perfil de Taller Bruma' }).click()
  await page.waitForURL(/creator\/bruma/)
  await heading('Taller Bruma').waitFor()
  await page.getByText('Precio de ejemplo «desde»', { exact: false }).waitFor()
  await shot('02-perfil.png')

  await page.getByRole('link', { name: /Solicitar cotización/ }).click()
  await heading('Cuéntale tu idea').waitFor()
  await page.getByLabel('Nombre del proyecto').fill('Lobo de prueba')
  await page.getByLabel('Descripción del encargo').fill(
    'Parcial de lobo con orejas móviles, pelaje turquesa y referencias adjuntas para demostrar el flujo.',
  )
  await page.getByRole('button', { name: /Lobo de niebla/ }).click()
  await page.locator('input[type="number"]').fill('9000')
  await page.getByLabel('Fecha deseada').fill('2027-06-15')
  await page.getByLabel('País', { exact: true }).fill('México')
  await page.getByRole('button', { name: 'Enviar solicitud' }).click()
  await page.getByText('Debes confirmar que tienes 18 años o más.').waitFor()
  await shot('03-solicitud-validacion.png')
  await page.getByText('Declaro que tengo 18 años o más.').click()
  await page.getByRole('button', { name: 'Enviar solicitud' }).click()
  await page.waitForURL(/commission\/FUR-104/)
  await heading('Lobo de prueba').waitFor()
  await page.getByText('Esperando cotización del creador').waitFor()
  await page.reload()
  await heading('Lobo de prueba').waitFor()
  await page.getByText('Esperando cotización del creador').waitFor()
  await shot('04-expediente-solicitud.png')

  await switchRole('Creador')
  await nav.getByRole('link', { name: /Mi estudio/ }).click()
  await heading('Mi estudio').waitFor()
  const studioRequest = page.locator('.studio-request').filter({ hasText: 'Lobo de prueba' })
  await studioRequest.waitFor()
  await page.getByRole('button', { name: 'Preparar cotización' }).click()
  await page.getByLabel('Alcance').fill(
    'Parcial canino con cabeza, manos y cola. Incluye dos revisiones y forro interior.',
  )
  await page.getByLabel('Precio', { exact: true }).fill('9500')
  await page.getByRole('button', { name: /Emitir cotización/ }).click()
  await page.getByText('Esperando comprador').waitFor()
  await shot('05-panel-creador.png')

  await switchRole('Comprador')
  await nav.getByRole('link', { name: /Mis encargos/ }).click()
  await page.locator('.order-card').filter({ hasText: 'Lobo de prueba' }).click()
  await heading('Lobo de prueba').waitFor()
  await page.getByRole('button', { name: 'Aceptar cotización' }).first().click()
  await page.getByRole('button', { name: /Aceptar y crear expediente/ }).click()
  await page.locator('.status-pill').filter({ hasText: 'Pendiente de pago' }).first().waitFor()
  await page.getByRole('button', { name: /Simular pago/ }).click()
  await page.getByText('Entiendo que este pago es una simulación.').click()
  await page.getByRole('button', { name: /Confirmar pago simulado/ }).click()
  await page.locator('.payment-status').filter({ hasText: 'Pago simulado confirmado' }).waitFor()
  await page.locator('.status-pill').filter({ hasText: 'En proceso' }).first().waitFor()
  await shot('06-expediente-pagado.png')
  await page.reload()
  await page.locator('.payment-status').filter({ hasText: 'Pago simulado confirmado' }).waitFor()

  await switchRole('Creador')
  await nav.getByRole('link', { name: /Mi estudio/ }).click()
  await page.getByRole('tab', { name: /Encargos/ }).click()
  const orderRow = page.locator('.data-row').filter({ hasText: 'Lobo de prueba' })
  await orderRow.getByRole('button', { name: 'Completar' }).click()
  await page.getByText('Encargo marcado como completado.').waitFor()

  await switchRole('Comprador')
  await nav.getByRole('link', { name: /Mis encargos/ }).click()
  await page.locator('.order-card').filter({ hasText: 'Lobo de prueba' }).click()
  await heading('Lobo de prueba').waitFor()
  await page.locator('.status-pill').filter({ hasText: 'Completado' }).first().waitFor()
  assert.equal(await page.locator('.progress-card.complete').count(), 3)
  await shot('07-expediente-completado.png')

  await switchRole('Administrador')
  await nav.getByRole('link', { name: /Panel admin/ }).click()
  await heading('Panel administrativo').waitFor()
  await shot('08-admin-resumen.png')
  await page.getByRole('tab', { name: 'Solicitudes' }).click()
  const adminRow = page.locator('.admin-request-wrap').filter({ hasText: 'Lobo de prueba' })
  await adminRow.getByRole('button', { name: 'Recomendar' }).click()
  const options = adminRow.locator('.shortlist-option')
  assert.equal(await options.count(), 10)
  for (let index = 0; index < 3; index++) {
    await options.nth(index).locator('.shortlist-check').click()
    await options
      .nth(index)
      .getByLabel('Motivo de la recomendación')
      .fill(`Motivo ficticio de curaduría número ${index + 1}.`)
  }
  await adminRow.getByText('3/3 seleccionados').waitFor()
  assert.equal(await options.nth(3).getByRole('checkbox').isDisabled(), true)
  await adminRow.getByRole('button', { name: /Publicar selección/ }).click()
  await page.getByText('Selección publicada con motivos para el comprador.').waitFor()
  await adminRow.locator('.published-shortlist').waitFor()
  await shot('09-admin-curaduria.png')
  await page.getByRole('tab', { name: 'Creadores' }).click()
  await page.getByRole('button', { name: /Por revisar/ }).click()
  const pendingCreator = page.locator('.admin-creator-card').filter({ hasText: 'Pixel & Pelaje' })
  await pendingCreator.getByRole('button', { name: 'Aprobar' }).click()
  await page.getByText('Pixel & Pelaje marcado como aprobado.').waitFor()
  await page.getByText('No hay perfiles pendientes de revisión').waitFor()
  await page.getByRole('tab', { name: 'Encargos' }).click()
  const adminOrder = page.locator('.data-row').filter({ hasText: 'Lobo de prueba' })
  await adminOrder.locator('.status-pill').filter({ hasText: 'Completado' }).waitFor()
  await shot('10-admin-encargos.png')

  await page.locator('.site-footer').getByRole('link', { name: 'Consultar por código' }).click()
  await page.getByRole('heading', { name: 'Recupera una selección por código.' }).waitFor()
  const codeInput = page.getByLabel('Código de solicitud')
  async function submitCode(value) {
    await codeInput.fill(value)
    await page.getByRole('button', { name: 'Ver recomendaciones' }).click()
  }
  await submitCode('abc')
  await page.getByText('Usa el formato FUR- seguido de tres dígitos.').waitFor()
  assert.equal(await codeInput.getAttribute('aria-invalid'), 'true')
  await submitCode('FUR-503')
  await page.getByText('No pudimos consultar', { exact: false }).waitFor()
  await submitCode('FUR-000')
  await page.getByText('Sin recomendaciones', { exact: true }).waitFor()
  await submitCode(' fur-101 ')
  await page.getByText('Buscando la selección…').waitFor()
  await page.getByText('Taller Bruma').first().waitFor()
  assert.equal(await page.locator('.lookup-maker').count(), 2)
  await shot('11-consulta-codigos.png')
  await Promise.all(pending)
  assert.deepEqual(
    events.map((event) => event.event),
    [
      'lookup.invalid',
      'lookup.started',
      'adapter.failed',
      'lookup.started',
      'lookup.empty',
      'lookup.started',
      'lookup.ready',
    ],
  )
  for (const index of [1, 3, 5]) assert.equal(events[index].operationId, events[index + 1].operationId)
  assert.equal(new Set(events.map((event) => event.operationId)).size, 4)
  await writeFile(path.join(dir, 'events.json'), JSON.stringify(events, null, 2))

  await page.getByLabel('Cambiar rol de demostración').click()
  const reset = page.locator('.role-menu-foot').getByRole('button', { name: /Restablecer demostración/ })
  await reset.click()
  await page.locator('.role-menu-foot').getByRole('button', { name: /Pulsa de nuevo para confirmar/ }).click()
  await heading('Tu próximo personaje').waitFor()
  await nav.getByRole('link', { name: /Mis encargos/ }).click()
  const seedOrder = page.locator('.order-card').filter({ hasText: 'Mi lobo de niebla' })
  await seedOrder.waitFor()
  assert.equal(await page.locator('.order-card').filter({ hasText: 'Lobo de prueba' }).count(), 0)
  assert.equal(await seedOrder.count(), 1)

  await page.setViewportSize({ width: 390, height: 844 })
  await go('/explore')
  await page.locator('h2').filter({ hasText: 'Creadores para tu próximo encargo' }).waitFor()
  await assertFits()
  await shot('12-explorar-movil.png')
  await go('/creator/bruma')
  await heading('Taller Bruma').waitFor()
  await assertFits()
  await shot('13-perfil-movil.png')
  await go('/request/new/bruma')
  await heading('Cuéntale tu idea').waitFor()
  await assertFits()
  await shot('14-solicitud-movil.png')
  await go('/commission/FUR-101')
  await heading('Mi lobo de niebla').waitFor()
  await assertFits()
  await shot('15-expediente-movil.png')

  await Promise.all(pending)
  assert.deepEqual(errors, [])
  console.log('Recorrido completo; capturas, eventos y verificación en', dir)
} catch (err) {
  console.error(err)
  process.exitCode =
    /Executable doesn't exist|ENOENT|Missing X server|Host system is missing dependencies/.test(
      String(err),
    )
      ? 78
      : 1
  if (context) {
    await context.tracing.stop({ path: path.join(dir, 'failure.zip') })
    const page = context.pages()[0]
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(dir, 'failure.png') })
  }
} finally {
  await browser?.close()
  if (server)
    await new Promise((resolve, reject) =>
      server.httpServer.close((err) => (err ? reject(err) : resolve())),
    )
}
