// Export the vector logo once when the design changes. CI uses the committed PNGs.
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'

const svg=readFileSync('assets/app-icon.svg','utf8')
mkdirSync('assets/icons',{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
try {
  const page=await browser.newPage()
  for (const [name,size] of [['favicon',32],['apple-touch-icon',180],['icon-192',192],['icon-512',512],['maskable-512',512]]) {
    const source=name.startsWith('maskable') ? svg.replace('id="mark"', 'id="mark" transform="translate(43.52 43.52) scale(.83)"') : svg
    const data=await page.evaluate(async ({source,size})=>{
      const img=new Image()
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source)
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      const ctx=canvas.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(img,0,0,size,size)
      return canvas.toDataURL('image/png').split(',')[1]
    },{source,size})
    writeFileSync('assets/icons/'+name+'.png',Buffer.from(data,'base64'))
  }
}finally{await browser.close()}
