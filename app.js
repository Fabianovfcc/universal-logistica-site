// Site da Universal Logística: calculadora (mesma conta do slide 3 e de calcularValor em precos.ts)
// e formulário que grava o lead no CRM (função cadastro_site do Supabase universal-growth).
(() => {
  const WPP = '5562992876718'
  const brl = (n) => 'R$ ' + Math.round(n).toLocaleString('pt-BR')
  const $ = (id) => document.getElementById(id)

  // WhatsApp com mensagem pronta
  // A página B2B (fornecedores.html) usa <body data-perfil="b2b">: muda textos, não a conta.
  const B2B = document.body.dataset.perfil === 'b2b'
  const textoWpp = B2B
    ? 'Oi, Fabiano! Vi a página para fornecedores da Universal Logística e quero entender quanto a minha entrega está custando.'
    : 'Oi, Fabiano! Vi o site da Universal Logística e quero entender quanto a minha entrega está custando.'
  document.querySelectorAll('[data-wpp]').forEach((a) => {
    a.href = `https://wa.me/${WPP}?text=${encodeURIComponent(textoWpp)}`
    a.target = '_blank'; a.rel = 'noopener'
  })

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
  }
  $('calc').addEventListener('input', calcular)
  calcular()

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
          p_mensagem: ((B2B ? '[Página fornecedores/B2B] ' : '') + (d.mensagem || '')).trim() || null, p_isca: d.site_url || null,
        }),
      })
      if (!r.ok) {
        const erro = await r.json().catch(() => ({}))
        throw new Error(erro.message || 'falha')
      }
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
