import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
class Element {
  constructor(){this.children=[]}
  append(...v){this.children.push(...v)}
  add(v){this.append(v)}
  replaceChildren(...v){this.children=v}
  setAttribute(){}
}
const map=new Map([...readFileSync('docs/index.html','utf8').matchAll(/id="(.*?)"/g)].map(m=>[m[1],new Element()]))
const get=id=>map.get(id)
globalThis.document={createElement:()=>new Element(),createElementNS:()=>new Element(),getElementById:get}
globalThis.Option=Element
globalThis.setTimeout=()=>0
globalThis.window={addEventListener(n,f){if(n==='hashchange')this.load=f;else this[n]=f}}
globalThis.location={href:'https://example.org/',hash:''}
globalThis.history={replaceState(){}}
const data=new Map()
globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
let url
navigator.clipboard={writeText(v){url=v}}
await import('../docs/app.js')
get('ornek').onclick()
get('sakla').checked=true
get('sakla').onchange()
get('ad').value='Yurt'
get('kaydet').onclick()
assert.equal(data.size,1)
const bakiye=get('bakiye').textContent
assert.match(bakiye,/açık/)
get('paylas').onclick()
get('sil').onclick()
assert.equal(data.size,0)
location.hash=new URL(url).hash
window.load()
assert.equal(get('bakiye').textContent,bakiye)
get('yanit').value='Örnek {tarih gibi. {"ozet":"4.000 TL ve 999 TL"}'
get('incele').onclick()
assert.match(get('yorum').textContent,/999 TL doğrulanamadı/)
assert.doesNotMatch(get('yorum').textContent,/4.000 TL doğrulanamadı/)
get('haber').value='KYK bursuna yüzde 25 zam bekleniyor.'
get('zamIncele').onclick()
assert.match(get('zamDurum').textContent,/1 bulgu/)
get('sakla').checked=true
get('zamSonuc').children[0].children[0].children[1].children[6].children[0].onclick()
assert.match(get('durum').textContent,/Ocak 2027'den itibaren %25/)
assert.doesNotMatch(data.get('kampus-cebim'),/bekleniyor/)
assert.equal(JSON.parse(data.get('kampus-cebim')).s.gelir[0].oran,25)
get('sil').onclick()
assert.equal(get('haber').value,'')
