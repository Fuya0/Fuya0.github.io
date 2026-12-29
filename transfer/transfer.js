(() => {
  'use strict'
  const el = id => document.getElementById(id)
  const format = 'fuyao-backup'
  const limit = 2 * 1024 * 1024
  const fav = 'esports-playbook:favorites:v1'
  const history = 'playbook.lab.adaptive.v1'
  const archive = 'playbook.lab.reports.v1'
  const baseline = 'playbook.lab.baseline.v1'
  const game = 'neon-coast.game.v1'
  const settings = 'neon-coast.settings.v1'
  const sports = [fav, history, archive, baseline]
  const coast = [game, game + '.backup', game + '.checkpoint', settings]
  const names = new Map([...sports, ...coast].map((key, i) => [key,
    ['收藏', '训练报告', '旧版报告', '训练设置', '游戏进度', '备用存档', '检查点', '游戏设置'][i]]))
  const object = v => v && typeof v === 'object' && !Array.isArray(v)
  const position = p => object(p) && Number.isFinite(p.x) && Number.isFinite(p.z)
  function valid(key, v) {
    if (key === fav) return Array.isArray(v) && v.every(id => typeof id === 'string' && /^[a-zA-Z0-9_.:-]{1,128}$/.test(id))
    if (key === history || key === archive) return Array.isArray(v) &&
      v.every(r => object(r) && Number.isFinite(r.time) && object(r.base) && Array.isArray(r.records) && r.records.every(object))
    if (key === baseline) return object(v) && typeof v.last === 'string' &&
      Object.entries(v).every(([k, b]) => k === 'last' || (object(b) && b.game === k && Number.isFinite(b.sens) && Number.isFinite(b.dpi)))
    if (key === settings) return object(v) && Object.keys(v).some(k => ['station','volume','quality','muted','climate','weather'].includes(k))
    return coast.includes(key) && object(v) && v.version === 1 && position(v.player) &&
      Number.isFinite(v.cash) && Array.isArray(v.cars) && v.cars.every(c => position(c) && typeof c.id === 'string' && c.id)
  }
  function parse(raw) {
    return JSON.parse(raw, (k, v) => {
      if (['__proto__','constructor','prototype'].includes(k) || /[<>"']/.test(k) ||
          (typeof v === 'string' && /[<>"']/.test(v)) ||
          (typeof v === 'number' && !Number.isFinite(v))) throw Error('invalid field')
      return v
    })
  }
  function status(id, text, error = false) {
    el(id).textContent = text
    el(id).classList.toggle('error', error)
  }
  function describe(entries) {
    return entries.map(([k,v]) => names.get(k) + (Array.isArray(v) ? ' × ' + v.length : '')).join('、')
  }
  function collect() {
    const data = {}, skipped = []
    for (const [id, keys] of [['sports', sports], ['coast', coast]]) {
      const list = []
      for (const key of keys) {
        const raw = localStorage.getItem(key)
        if (raw === null) continue
        try {
          const value = parse(raw)
          if (!valid(key, value)) throw Error('invalid item')
          if (Array.isArray(value) && !value.length) continue
          list.push([key, value])
          if (el(id).checked) data[key] = value
        } catch { skipped.push(names.get(key)) }
      }
      el(id + '-count').textContent = describe(list) || '暂无可导出数据'
      el(id).disabled = !list.length
    }
    el('download').disabled = !Object.keys(data).length
    return {data, skipped}
  }
  function refresh(download = false) {
    try {
      const {data, skipped} = collect()
      let message = ''
      if (download && !el('download').disabled) {
        const blob = new Blob([JSON.stringify({format, version:1, data})], {type:'application/json'})
        if (blob.size > limit) return status('out', '文件超过 2 MB，请分开导出。', true)
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = 'Fuyao-' + location.hostname + '-' + Date.now() + '.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 30000)
        message = '已请求下载，请确认备份文件保存成功。'
      }
      if (skipped.length) message += '以下项目格式异常，未导出，请在原站检查：' + skipped.join('、')
      status('out', message, !!skipped.length)
    } catch {
      el('download').disabled = true
      status('out', '无法读取本地数据，请允许此站点使用浏览器存储。', true)
    }
  }
  function merge(key, original, incoming) {
    if (original === null) return incoming
    if (key !== fav && key !== history && key !== archive) return incoming
    const prior = parse(original)
    if (!valid(key, prior)) throw Error('invalid prior')
    if (key === fav) return [...new Set([...prior, ...incoming])]
    return [...new Map([...incoming, ...prior].map(r => [r.time, r])).values()].sort((a,b) => b.time - a.time)
  }
  let pending = []
  el('file').onchange = async () => {
    const file = el('file').files[0]
    pending = []
    el('restore').hidden = true
    if (!file) return status('summary', '选择文件后可预览内容。')
    if (file.size > limit) return status('summary', '文件超过 2 MB。', true)
    try {
      const raw = await file.text()
      if (file !== el('file').files[0]) return
      const source = parse(raw)
      if (source?.format !== format || source.version !== 1 || !object(source.data)) throw Error('invalid file')
      const entries = Object.entries(source.data)
      if (!entries.length || !entries.every(([k, v]) => valid(k, v))) throw Error('invalid data')
      const changes = entries.map(([k, v]) => {
        const old = localStorage.getItem(k)
        return {k, old, next:JSON.stringify(merge(k, old, v))}
      }).filter(c => c.old !== c.next)
      const replaced = changes.filter(c => c.old !== null && ![fav, history, archive].includes(c.k)).map(c => names.get(c.k))
      if (!changes.length) return status('summary', '本机已有这些数据，无需导入。')
      status('summary', '文件包含：' + describe(entries) + (replaced.length ? '\n将覆盖本机的' + replaced.join('、') + '，请先备份。' : ''), !!replaced.length)
      pending = changes
      el('restore').textContent = replaced.length ? '确认覆盖并导入' : '确认导入'
      el('restore').hidden = false
    } catch {
      status('summary', '无法读取备份或本机数据。请检查浏览器权限，并选择本页导出的完整文件。', true)
    }
  }
  el('restore').onclick = () => {
    if (!pending.length) return
    const written = []
    try {
      for (const c of pending) {
        if (localStorage.getItem(c.k) !== c.old) throw Error('changed')
        localStorage.setItem(c.k, c.next)
        written.push(c)
      }
      status('summary', '已导入。请重新打开对应页面查看。')
    } catch {
      let failed = false
      for (const {k, old, next} of written.reverse()) {
        try {
          if (localStorage.getItem(k) !== next) throw Error('changed')
          if (old === null) localStorage.removeItem(k)
          else localStorage.setItem(k, old)
        } catch { failed = true }
      }
      status('summary', failed ? '导入中断，部分更改未撤销。请保留备份并检查本机数据。' :
        '导入中断，未保留本次更改。请关闭其他标签页，检查存储空间后重新选择文件。', true)
    }
    pending = []
    el('file').value = ''
    el('restore').hidden = true
    refresh()
  }
  el('host').textContent = location.hostname
  el('download').onclick = () => refresh(true)
  el('sports').onchange = el('coast').onchange = () => refresh()
  window.addEventListener('storage', () => refresh())
  refresh()
})()
