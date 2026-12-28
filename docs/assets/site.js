const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
function setLanguage(lang) {
  document.documentElement.lang = lang
  try { localStorage.setItem('dex-hand-language', lang) } catch {}
  all('a[href^="index.html"],a[href^="report.html"]').forEach(a => {
    const [path, anchor] = a.getAttribute('href').split('#')
    a.href = path.split('?')[0] + '?lang=' + lang + (anchor ? '#' + anchor : '')
  })
  all('img[data-en]').forEach(im => im.alt = im.dataset[lang])
  document.title = (document.body.classList.contains('paper') ? (lang==='zh'?'技术报告 · ':'Technical Report · '):'') + (lang==='zh'?'视觉与触觉协同的五指抓取':'Vision and Touch for Five-Finger Grasping')
}
let initial = new URLSearchParams(location.search).get('lang')
try { initial ||= localStorage.getItem('dex-hand-language') } catch {}
setLanguage(initial === 'zh' ? 'zh' : 'en')
$('#language').onclick = () => {
  const lang = document.documentElement.lang === 'zh' ? 'en' : 'zh'
  setLanguage(lang)
  try { history.replaceState(null,'','?lang='+lang+location.hash) } catch {}
}
const replay = $('.screen img')
if (replay) {
  const canvas = $('canvas')
  function pause(value) {
    if (value && replay.naturalWidth) {
      canvas.width = replay.naturalWidth
      canvas.height = replay.naturalHeight
      canvas.getContext('2d').drawImage(replay,0,0)
    } else value = false
    replay.hidden = value
    canvas.hidden = !value
    $('#pause [lang=en]').textContent = value ? '▶ Play' : 'Ⅱ Pause'
    $('#pause [lang=zh]').textContent = value ? '▶ 播放' : 'Ⅱ 暂停'
  }
  $('#pause').onclick = () => pause(!replay.hidden)
  all('[data-clip]').forEach(el => el.onclick = () => {
    all('[data-clip]').forEach(b => b.setAttribute('aria-pressed',b===el))
    pause(false)
    replay.src = 'assets/'+el.dataset.clip+'.gif'
    for (const lang of ['en','zh']) replay.dataset[lang] = el.querySelector('[lang='+lang+']').textContent
    replay.alt = replay.dataset[document.documentElement.lang]
  })
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (replay.complete) pause(true)
    else replay.addEventListener('load',()=>pause(true),{once:true})
  }
}
// A printed report travels without its local image directory.
const localFigures = all('.paper .trip a').map(a => [a, a.getAttribute('href')])
window.addEventListener('beforeprint', () => localFigures.forEach(([a]) => a.removeAttribute('href')))
window.addEventListener('afterprint', () => localFigures.forEach(([a, href]) => a.setAttribute('href',href)))
