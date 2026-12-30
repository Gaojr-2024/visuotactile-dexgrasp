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
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
all('.player').forEach(player => {
  const video = player.querySelector('video')
  const toggle = player.querySelector('.toggle')
  let requested = !reduced.matches
  function refresh() {
    toggle.querySelector('[lang=en]').textContent = video.paused ? '▶ Play' : 'Ⅱ Pause'
    toggle.querySelector('[lang=zh]').textContent = video.paused ? '▶ 播放' : 'Ⅱ 暂停'
    const current = player.querySelector('[aria-pressed=true]')
    video.setAttribute('aria-label',current.querySelector('[lang='+document.documentElement.lang+']').textContent)
  }
  function resume() {
    video.play().catch(refresh)
  }
  toggle.onclick = () => {
    requested = video.paused
    if (requested) resume()
    else video.pause()
  }
  video.onplay = video.onpause = refresh
  const expand = document.createElement('button')
  expand.className = 'expand'
  expand.innerHTML = '<span lang="en">Full screen</span><span lang="zh">全屏</span>'
  toggle.after(expand)
  expand.onclick = video.ondblclick = () => {
    if (video.requestFullscreen) video.requestFullscreen().catch(() => window.open(video.src,'_blank','noopener'))
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen()
    else window.open(video.src,'_blank','noopener')
  }
  video.addEventListener('fullscreenchange',()=>video.controls=!!document.fullscreenElement)
  video.addEventListener('pause',()=>{if (document.fullscreenElement) requested=false})
  video.addEventListener('play',()=>{requested=true})
  player.querySelectorAll('[data-clip]').forEach(btn => btn.onclick = () => {
    player.querySelectorAll('[data-clip]').forEach(b => b.setAttribute('aria-pressed',b===btn))
    if (player.closest('.hero')) {
      player.querySelector('small [lang=en]').textContent=btn.dataset.clip==='retry'?'Internal tabletop trial':'Unseen objects · tabletop'
      player.querySelector('small [lang=zh]').textContent=btn.dataset.clip==='retry'?'内部桌面试验 · 重试':'外部未见物体 · 桌面抓取'
    }
    video.removeAttribute('poster')
    video.src = 'assets/'+btn.dataset.clip+'.mp4'
    requested = true
    resume()
    refresh()
  })
  document.querySelector('#language').addEventListener('click',refresh)
  refresh()
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && requested) resume()
    else video.pause()
  },{threshold:.15}).observe(player)
})
// A printed report travels without its local image directory.
const localFigures = all('.paper .trip a').map(a => [a, a.getAttribute('href')])
window.addEventListener('beforeprint', () => localFigures.forEach(([a]) => a.removeAttribute('href')))
window.addEventListener('afterprint', () => localFigures.forEach(([a, href]) => a.setAttribute('href',href)))

if(location.hash==='#codec-example'){
 const example=document.querySelector('#codec-example')
 if(example){ example.open=true; example.scrollIntoView() }
}

const comparison = $('.cup-grid')
if (comparison) {
  const videos = [...comparison.querySelectorAll('video')]
  const toggle = $('.cup-toggle')
  let requested = !reduced.matches, visible = false, delay = null
  function syncPlayback(){
    const play = requested && visible && !document.hidden
    for (const v of videos) {
      if (play && !delay) v.play().catch(()=>{})
      else v.pause()
    }
    toggle.querySelector('[lang=en]').textContent=requested?'Pause all':'Play all'
    toggle.querySelector('[lang=zh]').textContent=requested?'全部暂停':'全部播放'
  }
  function restart(){
    clearTimeout(delay)
    delay=null
    videos.forEach(v=>v.currentTime=0)
    syncPlayback()
  }
  toggle.onclick=()=>{ requested=!requested; syncPlayback() }
  $('.cup-reset').onclick=()=>{requested=true; restart()}
  for(const v of videos){
    v.muted=true
    const expand=v.parentNode.querySelector('button')
    expand.onclick=v.onclick=()=>{
      if(v.requestFullscreen) v.requestFullscreen().catch(()=>window.open(v.src,'_blank','noopener'))
      else if(v.webkitEnterFullscreen) v.webkitEnterFullscreen()
      else window.open(v.src,'_blank','noopener')
    }
    v.onended=()=>{
      if(videos.every(x=>x.ended)&&!delay) delay=setTimeout(restart,1500)
    }
  }
  videos[0].ontimeupdate=()=>{
    if(!requested||!visible||videos[0].paused)return
    for(const v of videos.slice(1)){
      if(!v.seeking && v.readyState>=2 && !v.ended && Math.abs(v.currentTime-videos[0].currentTime)>.12) v.currentTime=videos[0].currentTime
    }
  }
  document.addEventListener('visibilitychange',syncPlayback)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    syncPlayback()
  },{threshold:.04}).observe(comparison)
}
