const ENDPOINT = `${process.env.NEXT_PUBLIC_ANALYTICS_URL}/api/events`
const IS_PROD = process.env.NODE_ENV === 'production'
const DEBUG = process.env.NEXT_PUBLIC_TRACK_DEBUG === 'true'

const SOCIAL = ['github.com', 'linkedin.com','gmail.com']
const SESSION_USER_ID = 't_sid'
const T_SPENT_ON_WEB = 't_active'
const T_SPENT_OFF_WEB = 't_away'
const VISITOR_ID = 't_vid'

type Meta = Record<string, string | number | boolean>

//storage helper helps to store and retrieve data from sessionStorage, which is a web storage mechanism that allows you to store key-value pairs in the browser's session. 
// The data stored in sessionStorage is specific to the current session and is cleared when the page session ends (e.g., when the browser tab is closed).

const store = {
  get(k: string) {
    try {
      return sessionStorage.getItem(k)
    } catch {
      return null
    }
  },
  set(k: string, v: string) {
    try {
      sessionStorage.setItem(k, v)
    } catch {}
  },
  del(k: string) {
    try {
      sessionStorage.removeItem(k)
    } catch {}
  },
}
 //function to generate a unique id for events and sessions
function uid(): string {
const chars ='ABCDEFGHIJKLMNOPQRSTUVWXYZ123456789'
const bytes = crypto.getRandomValues(new Uint8Array(16))
return Array.from(bytes).map((b) => chars[b % chars.length]).join('')

}
//function to get id for the person visiting different times or reloading the tab without closing them 
function sessionId(): string {
  let id = store.get(SESSION_USER_ID)
  if (!id) {
    id = uid()
    store.set(SESSION_USER_ID, id)
  }
  return id
}


//funtion to assign the same id to a returning user on the same device
function visitorId(): string {
  let id = localStorage.getItem(VISITOR_ID)

  if (!id) {
    id = 'VIS-' + uid()
    localStorage.setItem(VISITOR_ID, id)
  }

  return id
}







//function to detect the browser name based on the user agent string. It checks for specific patterns in the user agent string to identify popular browsers like Edge, Opera, Firefox, Samsung Internet, Chrome, and Safari.
//  If none of these patterns match, it returns 'Other'.

function browser(): string {
  const ua = navigator.userAgent
  if (/edg\//i.test(ua)) return 'Edge'
  if (/opr\/|opera/i.test(ua)) return 'Opera'
  if (/firefox|fxios/i.test(ua)) return 'Firefox'
  if (/samsungbrowser/i.test(ua)) return 'Samsung Internet'
  if (/chrome|crios/i.test(ua)) return 'Chrome'
  if (/safari/i.test(ua)) return 'Safari'
  return 'Other'
}
//function to determine the operating system of the users device 
function os(): string {
  const ua = navigator.userAgent
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS'
  if (/android/i.test(ua)) return 'Android'
  if (/windows/i.test(ua)) return 'Windows'
  if (/mac os x/i.test(ua)) return 'macOS'
  if (/linux/i.test(ua)) return 'Linux'
  return 'Other'
}
//ua is the short form for user agent, which is a 
// string that identifies the browser and operating system of the user.
//  The functions above use regular expressions to check the user agent string and 
// return the name of the browser or operating system.
function deviceType(): string {
  const ua = navigator.userAgent
  if (/ipad|tablet/i.test(ua)) return 'tablet'
  if (/android/i.test(ua) && !/mobi/i.test(ua)) return 'tablet'
  if (/mobi|iphone|android/i.test(ua)) return 'mobile'
  return 'desktop'
}



//the sender /user 

function send(
  type: 'pageview' | 'event',
  name: string | null,
  meta: Meta = {},
  duration?: number
) {
  if (typeof window === 'undefined') return
  if (navigator.doNotTrack === '1') return

//these are the things that will be sent to the fast api endpoint


  const payload = {
    event_id: uid(),
    type,
    name,
    ts: new Date().toISOString(),
    path: location.pathname,
    referrer: document.referrer,
    session_id: sessionId(),
    duration_s: duration,
    device_type: deviceType(),
    visitor_id: visitorId(),
    browser: browser(),
    os: os(),
    screen_w: screen.width,
    screen_h: screen.height,
    viewport_w: window.innerWidth,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    meta,
  }

  if (DEBUG) console.log('[track]', name ?? type, payload)
  if (!IS_PROD) return

  fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {})
}

export function track(name: string, meta: Meta = {}, duration?: number) {
  send('event', name, meta, duration)
}

export function trackPageview() {
  send('pageview', null)
}

// click classifications

function socialPlatform(href: string): string | undefined {
  try {
    const host = new URL(href).hostname.replace(/^www\./, '')
    const hit = SOCIAL.find((s) => host === s || host.endsWith('.' + s))
    return hit?.split('.')[0]
  } catch {
    console.log( `[track] invalid url: ${href}`)
    return undefined
    
  }
}

function autoName(el: HTMLElement, text: string, href: string): string | undefined {
  if (/explore.*work|view.*work|see.*work/i.test(text)) return 'explore_work_click'

  if (
    /\.pdf($|\?)/i.test(href) ||
    el.hasAttribute('download') ||
    /resume|\bcv\b/i.test(text)
  ) {
    return 'resume_download'
  }
  return undefined
}

/* ---------- main listeners ---------- */

export function initTracking(): () => void {
  if (typeof window === 'undefined') return () => {}

  

  let activeMs = Number(store.get(T_SPENT_ON_WEB) ?? 0)
  let since = document.visibilityState === 'visible' ? Date.now() : 0

  const stopClock = () => {
    if (!since) return
    activeMs += Date.now() - since
    since = 0
    store.set(T_SPENT_ON_WEB, String(activeMs))
  }

  const flushSession = () => {
    stopClock()
    send('event', 'session_time', {}, Math.round(activeMs / 1000))
  }

  const checkReturn = () => {
    const raw = store.get(T_SPENT_OFF_WEB)
    if (!raw) return
    store.del(T_SPENT_OFF_WEB)
    try {
      const { site, t } = JSON.parse(raw)
      const secs = Math.round((Date.now() - t) / 1000)
      if (secs >= 1 && secs <= 7200) {
        send('event', 'social_return', { label: site }, secs)
      }
    } catch {}
  }

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      flushSession()
    } else {
      since = Date.now()
      checkReturn()
    }
  }

  const onPageHide = () => {
    if (since) flushSession()
  }

  const onClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null
    const el = target?.closest<HTMLElement>('[data-track], a, button')
    if (!el) return

    const isLink = el.tagName === 'A'
    const href = isLink ? (el as HTMLAnchorElement).href : ''
    const text = (el.textContent ?? '').trim().slice(0, 50)
    const project = el.closest<HTMLElement>('[data-project]')?.dataset.project

    const site = isLink ? socialPlatform(href) : undefined
    if (site) {
      send('event', 'social_click', { label: site, href: href.slice(0, 200) })
      store.set(T_SPENT_OFF_WEB, JSON.stringify({ site, t: Date.now() }))
      return
    }

    const name =
      el.dataset.track ??
      (project ? 'project_click' : undefined) ??
      autoName(el, text, href) ??
      (isLink ? 'link_click' : 'button_click')

    const meta: Meta = { label: el.dataset.label ?? project ?? text }
    if (href) meta.href = href.slice(0, 200)
    if (project) meta.project = project

    send('event', name, meta)
  }

  const onSubmit = (e: SubmitEvent) => {
    const form = (e.target as HTMLElement | null)?.closest<HTMLFormElement>('form')
    if (!form) return
    send('event', form.dataset.track ?? 'inquiry_submit', {
      label: form.dataset.label ?? form.id ?? '',
    })
  }

  checkReturn()

  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('pageshow', checkReturn)
  document.addEventListener('click', onClick, true)
  document.addEventListener('submit', onSubmit, true)

  return () => {
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('pageshow', checkReturn)
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('submit', onSubmit, true)
  }
}

/* ---------- time spent per project ---------- */

export function observeProjects(): () => void {
  if (typeof window === 'undefined') return () => {}

  const started = new Map<Element, number>()
  const inView = new Set<Element>()
  const seen = new WeakSet<Element>()

  const flush = (el: Element) => {
    const t = started.get(el)
    if (t === undefined) return
    started.delete(el)
    const secs = Math.round((Date.now() - t) / 1000)
    if (secs >= 2) {
      const name = (el as HTMLElement).dataset.project ?? ''
      send('event', 'project_time', { label: name, project: name }, secs)
    }
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          inView.add(entry.target)
          if (document.visibilityState === 'visible') {
            started.set(entry.target, Date.now())
          }
        } else {
          inView.delete(entry.target)
          flush(entry.target)
        }
      }
    },
    { threshold: 0.4 }
  )

  const watch = (root: ParentNode) => {
    root.querySelectorAll<HTMLElement>('[data-project]').forEach((el) => {
      if (seen.has(el)) return
      seen.add(el)
      io.observe(el)
    })
  }

  watch(document)

  const mo = new MutationObserver(() => watch(document))
  mo.observe(document.body, { childList: true, subtree: true })

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      Array.from(started.keys()).forEach(flush)
    } else {
      inView.forEach((el) => started.set(el, Date.now()))
    }
  }
  document.addEventListener('visibilitychange', onVisibility)

  return () => {
    Array.from(started.keys()).forEach(flush)
    io.disconnect()
    mo.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
