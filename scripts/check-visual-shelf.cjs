const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { openStudio } = require('./studio-nav.cjs')
const url = process.argv[2] || 'http://127.0.0.1:8736/'

async function check(browser, width, height) {
  const mobile=width<700
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const id=name=>page.locator('#'+name)
  const click=target=>mobile ? target.tap() : target.click()
  const boot=()=>page.waitForFunction(()=>window.hydraSynth && document.getElementById('studioBoot').hidden)
  const quick=name=>id('quickList').getByRole('button',{name,exact:true})
  const favorite=id('sketchList').locator('.library-row').filter({hasText:'Nácar en fuga'}).locator('.favorite')
  try {
    await page.goto(url)
    await boot()
    const start=await page.evaluate(()=>cm.getValue())
    assert.match(start,/^\/\/ Semilla \d+ · seda/)
    await openStudio(page,'sectors')
    await id('clockRate').press('Home')
    await page.waitForFunction(()=>window.speed===-2)
    await click(id('resetRate'))
    assert.equal(await page.evaluate(()=>window.speed),1)
    await click(id('quickNext'))
    await click(quick('Seda líquida'))
    await page.waitForFunction(()=>document.getElementById('baseCard').dataset.pending==='false')
    assert.equal(await id('baseTitle').textContent(),'Seda líquida')
    await click(id('liveEdit'))
    await click(id('quickPrev'))
    await click(quick('Corona solar'))
    assert.match(await id('baseStatus').textContent(),/Seda líquida/)
    await click(id('applySectors'))
    await page.waitForFunction(()=>document.getElementById('baseCard').dataset.pending==='false')
    assert.equal(await quick('Corona solar').getAttribute('aria-pressed'),'true')
    await click(id('liveEdit'))
    if (mobile) await click(id('chooseOutput'))
    const png=page.waitForEvent('download')
    await click(id(mobile?'downloadFrame':'captureFrame'))
    assert.match((await png).suggestedFilename(),/\.png$/)
    assert.equal(await (await png).failure(),null)
    await openStudio(page,'library')
    await click(favorite)
    await page.reload()
    await boot()
    await openStudio(page,'library')
    await click(id('onlyFavorites'))
    assert.equal(await id('sketchList').locator('.library-row').count(),1)
    assert.equal(await favorite.getAttribute('aria-pressed'),'true')
    await id('findScore').fill('nacar')
    const match=id('sketchList').locator('img')
    await match.scrollIntoViewIfNeeded()
    await match.evaluate(image=>image.decode())
    await id('findScore').fill('sin resultados')
    assert.ok(await id('shelfNoResults').isVisible())
    await id('findScore').clear()
    await click(favorite)
    assert.equal(await page.evaluate(()=>document.activeElement.id),'onlyFavorites')
    await click(id('onlyFavorites'))
    for (const image of await id('sketchList').locator('img').all()) {
      await image.scrollIntoViewIfNeeded()
      await page.waitForFunction(el=>el.complete && el.naturalWidth>0,await image.elementHandle(),{timeout:5000})
    }
    assert.deepEqual(errors,[])
    console.log(width+'px · speed, quick scores, manual output, PNG, favorites and thumbnails OK')
  } finally { await page.close() }
}

async function main() {
  const browser=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-unsafe-swiftshader']})
  try {
    await check(browser,1440,900)
    await check(browser,375,812)
  } finally { await browser.close() }
}
main().catch(error=>{console.error(error);process.exitCode=1})
