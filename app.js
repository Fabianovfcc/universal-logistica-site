// Site da Universal Logística: calculadora (mesma conta do slide 3 e de calcularValor em precos.ts)
// e formulário que grava o lead no CRM (função cadastro_site do Supabase universal-growth).
(() => {
  const WPP = '5562992876718'
  const brl = (n) => 'R$ ' + Math.round(n).toLocaleString('pt-BR')
  const $ = (id) => document.getElementById(id)

  // WhatsApp com mensagem pronta
  // A página B2B (fornecedores.html) usa <body data-perfil="b2b">: muda textos, não a conta.
  const B2B = document.body.dataset.perfil === 'b2b'
  // A página curta dos vídeos (index.html, a página curta) usa <body data-pagina="5x2">: mesma conta, outro texto.
  const P5X2 = document.body.dataset.pagina === '5x2'
  const textoWpp = B2B
    ? 'Oi, Fabiano! Vi a página para fornecedores da Universal Logística e quero entender quanto a minha entrega está custando.'
    : P5X2
      ? 'Oi, Fabiano! Fiz a conta da 5x2 no site e quero ver com os números da minha entrega.'
      : 'Oi, Fabiano! Vi o site da Universal Logística e quero entender quanto a minha entrega está custando.'
  // Contagem anônima para o painel de dados da Mesa (tabela site_eventos): sem IP, sem cookie.
  // A sessão é um código aleatório que vive só nesta aba (sessionStorage). Links nossos podem trazer
  // ?utm_source=…&utm_campaign=…&utm_content=…&ref=<id do lead> para o painel saber de onde veio.
  const evento = (() => {
    const cfg = window.UNIVERSAL_SITE
    const guarda = (() => { try { return sessionStorage } catch { return null } })()
    const ler = (k) => guarda?.getItem('ul_' + k) ?? null
    const gravar = (k, v) => { try { guarda?.setItem('ul_' + k, v) } catch {} }
    const q = new URLSearchParams(location.search)
    for (const [k, p] of [['origem', 'utm_source'], ['campanha', 'utm_campaign'], ['conteudo', 'utm_content'], ['ref', 'ref']]) {
      if (q.get(p)) gravar(k, q.get(p).slice(0, 80))
    }
    let sessao = ler('sessao')
    if (!sessao) { sessao = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); gravar('sessao', sessao) }
    let refHost = ''
    try { refHost = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '' } catch {}
    if (refHost === location.hostname) refHost = ''
    if (refHost && !ler('referencia')) gravar('referencia', refHost)
    const deduz = (h) => /google\./.test(h) ? 'google' : /instagram|facebook|fb\./.test(h) ? 'instagram' : /tiktok/.test(h) ? 'tiktok' : /youtube|youtu\.be/.test(h) ? 'youtube' : /linkedin|lnkd/.test(h) ? 'linkedin' : /mail|outlook|yahoo/.test(h) ? 'email' : h ? 'outro_site' : 'direto'
    const pagina = /privacidade/.test(location.pathname) ? 'privacidade' : B2B ? 'fornecedores' : 'varejo'
    const celular = matchMedia('(max-width: 760px)').matches || /Mobi|Android/i.test(navigator.userAgent)
    return (tipo, valor = null) => {
      if (!cfg?.supabaseUrl || !cfg?.anonKey || location.protocol === 'file:') return
      fetch(`${cfg.supabaseUrl}/rest/v1/rpc/registrar_evento_site`, {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey },
        body: JSON.stringify({
          p_tipo: tipo, p_pagina: pagina, p_sessao: sessao,
          p_origem: ler('origem') ?? deduz(ler('referencia') ?? ''), p_campanha: ler('campanha'), p_conteudo: ler('conteudo'),
          p_referencia: ler('referencia'), p_dispositivo: celular ? 'celular' : 'computador', p_valor: valor, p_ref: ler('ref'),
        }),
      }).catch(() => {})
    }
  })()
  evento('visita')
  document.addEventListener('click', (e) => { if (e.target.closest?.('a[href*="wa.me"]')) evento('whatsapp', ultimo?.total ?? null) })

  const ligarWpp = (texto) => document.querySelectorAll('[data-wpp]').forEach((a) => {
    a.href = `https://wa.me/${WPP}?text=${encodeURIComponent(texto)}`
    a.target = '_blank'; a.rel = 'noopener'
  })
  ligarWpp(textoWpp)

  // Checklist: acende o aviso com 2 ou mais
  const marcas = document.querySelectorAll('.checklist input')
  marcas.forEach((c) => c.addEventListener('change', () => {
    const n = [...marcas].filter((m) => m.checked).length
    $('resultado-check')?.classList.toggle('aceso', n >= 2)
  }))

  // Premissas = config_comercial.premissas_valor (slide 3)
  const P = { horaFunc: 25, horaEntregador: 20, dias: 22, desperdicio: 0.15 }
  let ultimo = null

  function num(id, padrao, min = 0, max = 1e6) {
    const v = parseFloat(String($(id).value).replace(',', '.'))
    return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : padrao
  }

  function calcular() {
    const entregadores = Math.round(num('c-entregadores', 3, 1, 500))
    const entregasDia = num('c-entregas', 40, 1, 10000)
    const combustivel = num('c-combustivel', 3000)
    const custoFalha = num('c-falha', 35)
    const hRota = num('c-hrota', 2, 0, 24)
    const hParada = num('c-hparada', 1, 0, 24)
    const taxa = num('c-taxa', 5, 0, 100) / 100
    const minSac = num('c-sac', 40, 0, 1440)
    const entregasMes = entregasDia * P.dias
    const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

    const itens = [
      ['Rota montada à mão', `${fmt(hRota)} h/dia × R$ ${P.horaFunc}/h × ${P.dias} dias`, hRota * P.horaFunc * P.dias],
      ['Combustível a mais em trajeto ruim', `15% de ${brl(combustivel)}/mês`, combustivel * P.desperdicio],
      [B2B ? 'Carro e motorista parados' : 'Entregador parado', `${fmt(hParada)} h/dia × ${entregadores} ${B2B ? 'motorista' : 'entregador'}${entregadores > 1 ? (B2B ? 's' : 'es') : ''} × R$ ${P.horaEntregador}/h × ${P.dias} dias`, hParada * entregadores * P.horaEntregador * P.dias],
      [B2B ? 'Entrega com problema (volta, falta, reentrega)' : 'Entregas frustradas', `${fmt(taxa * 100)}% de ${fmt(entregasMes)} entregas × ${brl(custoFalha)}`, taxa * entregasMes * custoFalha],
      [B2B ? 'Atendendo “o carro já saiu?”' : 'Atendendo “cadê meu pedido?”', `${fmt(minSac)} min/dia × R$ ${P.horaFunc}/h × ${P.dias} dias`, (minSac / 60) * P.horaFunc * P.dias],
    ].map(([d, c, v]) => [d, c, Math.round(v)])
    const total = itens.reduce((s, i) => s + i[2], 0)

    const tabela = $('c-tabela')
    tabela.replaceChildren(...itens.map(([d, c, v]) => {
      const tr = document.createElement('tr')
      const td1 = document.createElement('td'); td1.textContent = d
      const sm = document.createElement('small'); sm.textContent = c; td1.append(sm)
      const td2 = document.createElement('td'); td2.className = 'v'; td2.textContent = brl(v)
      tr.append(td1, td2); return tr
    }))
    $('c-total').innerHTML = `${brl(total)}<span style="font-size:18px">/mês</span>`
    $('c-ano').innerHTML = `≈ <b>${brl(total * 12)} por ano</b>`
    $('c-metade').innerHTML = `<small>FAÇA A CONTA</small>Se um sistema recuperar só <b class="verde">metade</b> disso, são <b class="verde">${brl(total / 2)} por mês</b> de volta ao caixa.`
    ultimo = { entregadores, entregasDia, total }
    if ($('c-vivo')) $('c-vivo').textContent = `${brl(total)}/mês`
    // Na página curta, o WhatsApp já leva a conta da pessoa: ela só aperta enviar.
    if (P5X2) ligarWpp(`Oi, Fabiano! Fiz a conta da 5x2 no site: ${entregadores} entregador${entregadores > 1 ? 'es' : ''}, ${fmt(entregasDia)} entregas por dia, perda estimada de ${brl(total)} por mês. Quero ver isso com os números de verdade.`)
  }
  $('calc').addEventListener('input', calcular)
  // Botões de tamanho: um toque preenche os 3 números principais (conta como uso da calculadora)
  document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    const [e, d, h] = b.dataset.preset.split(',')
    $('c-entregadores').value = e; $('c-entregas').value = d; $('c-hrota').value = h
    document.querySelectorAll('[data-preset]').forEach((x) => x.classList.toggle('ativo', x === b))
    $('calc').dispatchEvent(new Event('input', { bubbles: true }))
  }))
  calcular()

  // Painel: chegou na calculadora (1x) e usou de verdade (3 s depois da última mudança, 1x por página)
  const secaoCalc = document.getElementById('calculadora')
  if (secaoCalc && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { evento('calculadora_vista'); obs.disconnect() } }, { threshold: 0.3 })
    obs.observe(secaoCalc)
  }
  // Medição detalhada (21/12/2026): rolagem, primeiro toque, resultado visto e tempo na calculadora (1x cada)
  const marcos = [25, 50, 75, 100], vistos = new Set()
  const medirRolagem = () => {
    const alto = document.documentElement.scrollHeight - innerHeight
    const pct = alto <= 0 ? 100 : Math.round((scrollY / alto) * 100)
    for (const m of marcos) if (pct >= m - 2 && !vistos.has(m)) { vistos.add(m); evento('rolagem_' + m) }
    if (vistos.size === marcos.length) removeEventListener('scroll', rolou)
  }
  let quadro = 0
  const rolou = () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; medirRolagem() }) }
  addEventListener('scroll', rolou, { passive: true })
  let tocou = false
  const primeiroToque = (e) => {
    if (tocou || !e.target.closest?.('#calc, [data-preset]')) return
    tocou = true; evento('calculadora_toque')
  }
  document.addEventListener('pointerdown', primeiroToque, true)
  document.addEventListener('focusin', primeiroToque, true)
  if (secaoCalc && 'IntersectionObserver' in window) {
    let tempo = null
    const obsTempo = new IntersectionObserver((en) => {
      if (en.some((x) => x.isIntersecting)) { if (!tempo) tempo = setTimeout(() => { evento('calculadora_tempo'); obsTempo.disconnect() }, 15000) }
      else { clearTimeout(tempo); tempo = null }
    }, { threshold: 0.3 })
    obsTempo.observe(secaoCalc)
  }
  const caixaTotal = $('c-total')
  const resultadoVisto = () => {
    if (!caixaTotal || !('IntersectionObserver' in window)) return
    const obsRes = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { evento('calculadora_resultado', ultimo?.total ?? null); obsRes.disconnect() } }, { threshold: 0.6 })
    obsRes.observe(caixaTotal)
  }
  let usou = false, espera = null
  $('calc').addEventListener('input', () => {
    if (usou) return
    clearTimeout(espera)
    espera = setTimeout(() => { usou = true; evento('calculadora_usada', ultimo?.total ?? null); resultadoVisto() }, 3000)
  })

  // Formulário → CRM
  const form = $('form-lead')
  const msg = $('form-msg')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const d = Object.fromEntries(new FormData(form))
    const tel = String(d.telefone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
    msg.className = 'msg erro'
    if (String(d.nome).trim().length < 2) return (msg.textContent = 'Informe seu nome.')
    if (String(d.empresa).trim().length < 2) return (msg.textContent = 'Informe o nome da empresa.')
    if (tel.length < 10 || tel.length > 11) return (msg.textContent = 'Informe o WhatsApp com DDD.')

    const cfg = window.UNIVERSAL_SITE
    const botao = form.querySelector('button')
    botao.disabled = true
    msg.className = 'msg'; msg.textContent = 'Enviando…'
    try {
      if (!cfg?.supabaseUrl || !cfg?.anonKey) throw new Error('sem config')
      const r = await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/cadastro_site`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey },
        body: JSON.stringify({
          p_empresa: d.empresa, p_nome: d.nome, p_telefone: tel, p_email: d.email || null,
          p_cidade: d.cidade || null, p_entregas_dia: Math.round(ultimo?.entregasDia ?? 0) || null,
          p_entregadores: ultimo?.entregadores ?? null, p_perda_estimada: ultimo?.total ?? null,
          p_mensagem: ((B2B ? '[Página fornecedores/B2B] ' : P5X2 ? '[Página curta 5x2] ' : '') + (d.mensagem || '')).trim() || null, p_isca: d.site_url || null,
        }),
      })
      if (!r.ok) {
        const erro = await r.json().catch(() => ({}))
        throw new Error(erro.message || 'falha')
      }
      evento('formulario', ultimo?.total ?? null)
      form.reset()
      msg.className = 'msg ok'
      msg.textContent = 'Recebido! O Fabiano vai te chamar no WhatsApp em breve.'
    } catch (err) {
      msg.className = 'msg erro'
      const conhecido = /DDD|e-mail|empresa|nome|Muitos/i.test(err.message) ? err.message : null
      msg.innerHTML = ''
      msg.append(conhecido ?? 'Não consegui enviar agora. ')
      if (!conhecido) {
        const a = document.createElement('a')
        a.href = `https://wa.me/${WPP}?text=${encodeURIComponent(textoWpp)}`; a.target = '_blank'; a.rel = 'noopener'
        a.textContent = 'Chame no WhatsApp'
        msg.append(a)
      }
    } finally {
      botao.disabled = false
    }
  })
})()
