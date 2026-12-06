// 0028 — PISO MÍNIMO de seed por UF: toda capital com >= 2 imóveis e >= 2
// demandas (interests) seed ativos. Complementa a 0027 (imutável), que deixou
// estados de peso mínimo zerados — confirmado: RR (Boa Vista) 0 imóveis e 0
// demandas; AC/AP/RO com 1 interesse e/ou 1 imóvel.
//
// Idempotência POR UF: conta os registros is_seed=true && status='ativo' de
// cada UF; só cria o que falta para atingir o piso. UF já complete (DF, SP,
// RJ, …) NÃO recebe nada — reexecutar não duplica.
//
// Mesmo padrão da 0027: usuários seed reutilizados (cria só se faltar), bairros
// reais da capital, preços plausíveis, is_seed=true, app.save() direto na VM da
// migração — e, mesmo que re-salvos, os hooks de e-mail checam is_seed e pulam.
// Nenhuma linha nova em notification_logs.
//
// Convenções JSVM: lógica inline no corpo do callback, nada de java.*,
// DynamicModel não é necessário aqui (findRecordsByFilter devolve array).
migrate(
  (app) => {
    const FLOOR = 2
    const UFS = [
      { uf: 'DF', city: 'Brasília' },
      { uf: 'SP', city: 'São Paulo' },
      { uf: 'RJ', city: 'Rio de Janeiro' },
      { uf: 'MG', city: 'Belo Horizonte' },
      { uf: 'RS', city: 'Porto Alegre' },
      { uf: 'PR', city: 'Curitiba' },
      { uf: 'BA', city: 'Salvador' },
      { uf: 'PE', city: 'Recife' },
      { uf: 'CE', city: 'Fortaleza' },
      { uf: 'GO', city: 'Goiânia' },
      { uf: 'SC', city: 'Florianópolis' },
      { uf: 'ES', city: 'Vitória' },
      { uf: 'MT', city: 'Cuiabá' },
      { uf: 'MS', city: 'Campo Grande' },
      { uf: 'PA', city: 'Belém' },
      { uf: 'AM', city: 'Manaus' },
      { uf: 'MA', city: 'São Luís' },
      { uf: 'RN', city: 'Natal' },
      { uf: 'PB', city: 'João Pessoa' },
      { uf: 'AL', city: 'Maceió' },
      { uf: 'SE', city: 'Aracaju' },
      { uf: 'PI', city: 'Teresina' },
      { uf: 'TO', city: 'Palmas' },
      { uf: 'RO', city: 'Porto Velho' },
      { uf: 'AC', city: 'Rio Branco' },
      { uf: 'AP', city: 'Macapá' },
      { uf: 'RR', city: 'Boa Vista' },
    ]

    // Guarda global: se nem o campo is_seed existir, não há nada a fazer.
    try {
      app.findRecordsByFilter('properties', 'is_seed = true', '', 1, 0)
    } catch (_) {
      console.log('seed_floor: campo is_seed ausente — rode a 0026/0027 antes.')
      return
    }

    // PRNG determinístico (mulberry32) — semente própria, não interfere na 0027.
    let seedState = 20281206
    function rnd() {
      seedState |= 0
      seedState = (seedState + 0x6d2b79f5) | 0
      let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    function pick(arr) {
      return arr[Math.floor(rnd() * arr.length)]
    }
    function randInt(min, max) {
      return min + Math.floor(rnd() * (max - min + 1))
    }
    function roundMoney(v) {
      return Math.round(v / 100) * 100
    }

    // ---- Bairros reais por capital (mesma tabela da 0027) ----
    const NEIGHBORHOODS = {
      DF: [
        'Asa Sul',
        'Asa Norte',
        'Lago Sul',
        'Águas Claras',
        'Taguatinga',
        'Ceilândia',
        'Sudoeste',
        'Octogonal',
        'Park Way',
        'Vila Planalto',
      ],
      SP: [
        'Pinheiros',
        'Vila Madalena',
        'Perdizes',
        'Jardins',
        'Moema',
        'Itaim Bibi',
        'Brooklin',
        'Tatuapé',
        'Santana',
        'Butantã',
      ],
      RJ: [
        'Copacabana',
        'Ipanema',
        'Botafogo',
        'Barra da Tijuca',
        'Tijuca',
        'Recreio dos Bandeirantes',
        'Laranjeiras',
        'Centro',
      ],
      MG: ['Savassi', 'Funcionários', 'Buritis', 'Santa Mônica', 'Serra', 'Nova Suíça', 'Centro'],
      RS: [
        'Moinhos de Vento',
        'Petrópolis',
        'Menino Deus',
        'Ipanema',
        'Centro Histórico',
        'Três Figueiras',
      ],
      PR: ['Batel', 'Água Verde', 'Bigorrilho', 'Juvevê', 'Centro', 'Bacacheri'],
      BA: ['Barra', 'Pituba', 'Caminho das Árvores', 'Rio Vermelho', 'Graça', 'Itapuã'],
      PE: ['Boa Viagem', 'Pina', 'Espinheiro', 'Graças', 'Casa Forte', 'Ipsep'],
      CE: ['Meireles', 'Aldeota', 'Papicu', 'Dionísio Torres', 'Varjota', 'Mucuripe'],
      GO: [
        'Setor Marista',
        'Setor Bueno',
        'Setor Oeste',
        'Jardim América',
        'Setor Sul',
        'Campinas',
      ],
      ES: ['Praia do Canto', 'Mata da Praia', 'Jardim da Penha', 'Santa Luíza', 'Centro'],
      MT: ['Jardim Itália', 'Bosque da Saúde', 'Jardim Aclimação', 'Centro Político'],
      MS: ['Amambaí', 'Carandá Bosque', 'Vila Margarida', 'Jardim dos Estados'],
      PA: ['Nazaré', 'Batista Campos', 'Marco', 'Terra Firme', 'Umarizal'],
      AM: ['Adrianópolis', 'Ponta Negra', 'Nossa Senhora das Graças', 'Chapada', 'Aleixo'],
      MA: ['Calhau', 'São Francisco', "Olho d'Água", 'Renascença II', 'Jaracaty'],
      RN: ['Ponta Negra', 'Lagoa Nova', 'Capim Macio', 'Petrópolis', 'Neópolis'],
      PB: ['Manaíra', 'Tambaú', 'Bancários', 'Altiplano', 'Bessa'],
      AL: ['Pajuçara', 'Jatiúca', 'Ponta Verde', 'Cruz das Almas', 'Farol'],
      SE: ['Jardins', 'Atalaia', 'Getulino Vargas', 'Siqueira Campos'],
      PI: ['Jockey', 'São Cristóvão', 'Piçarra', 'Fátima', 'Centro'],
      TO: ['Plano Diretor Sul', 'Plano Diretor Norte', 'Jardim Aureny', 'Setor Santa Laura'],
      RO: ['Embrapa', 'Nossa Senhora das Graças', 'Agenor de Carvalho', 'Cascalheira'],
      AC: ['Bosque', 'Tucumã', 'Aeroporto Velho', 'Distrito Industrial'],
      AP: ['Jardim Marco Zero', 'Santa Rita', 'Beirol', 'Trem'],
      RR: ['Mecejana', 'Buritis', 'Cauamé', 'Pricumã'],
    }

    // ---- Faixas de preço (venda R$ / aluguel R$) por capital — mesmas da 0027 ----
    const PRICE = {
      DF: { buy: [350000, 1800000], rent: [1200, 6500] },
      SP: { buy: [400000, 2000000], rent: [1500, 8000] },
      RJ: { buy: [380000, 1900000], rent: [1400, 7000] },
      MG: { buy: [320000, 1200000], rent: [1100, 4500] },
      RS: { buy: [300000, 1100000], rent: [1000, 4200] },
      PR: { buy: [300000, 1100000], rent: [1000, 4000] },
      BA: { buy: [280000, 950000], rent: [900, 3800] },
      PE: { buy: [280000, 950000], rent: [900, 3500] },
      CE: { buy: [260000, 900000], rent: [850, 3200] },
      GO: { buy: [300000, 950000], rent: [950, 3500] },
      SC: { buy: [320000, 1100000], rent: [1100, 4200] },
      ES: { buy: [300000, 950000], rent: [950, 3500] },
      MT: { buy: [320000, 900000], rent: [1000, 3200] },
      MS: { buy: [300000, 850000], rent: [950, 3000] },
      PA: { buy: [240000, 750000], rent: [800, 2600] },
      AM: { buy: [260000, 800000], rent: [850, 2800] },
      MA: { buy: [220000, 650000], rent: [750, 2400] },
      RN: { buy: [260000, 850000], rent: [850, 3000] },
      PB: { buy: [250000, 800000], rent: [800, 2800] },
      AL: { buy: [240000, 750000], rent: [800, 2600] },
      SE: { buy: [230000, 700000], rent: [750, 2400] },
      PI: { buy: [230000, 700000], rent: [750, 2400] },
      TO: { buy: [280000, 800000], rent: [900, 2800] },
      RO: { buy: [250000, 750000], rent: [850, 2600] },
      AC: { buy: [230000, 700000], rent: [750, 2400] },
      AP: { buy: [240000, 720000], rent: [800, 2500] },
      RR: { buy: [240000, 720000], rent: [800, 2500] },
    }

    const TYPES = ['apartamento', 'casa', 'cobertura', 'terreno', 'comercial']

    const TITLE_TEMPLATES = {
      apartamento: [
        'Apartamento {adj} no {b}, com {n} dormitórios',
        'Apartamento {adj} em {b} — pronto para morar',
        'Apartamento {adj} com área gourmet em {b}',
      ],
      casa: [
        'Casa {adj} no {b} com quintal e churrasqueira',
        'Casa {adj} em {b} — rua tranquila e arborizada',
        'Casa geminada {adj} no {b}, com 2 vagas',
      ],
      cobertura: [
        'Cobertura {adj} no {b} com terraço e vista livre',
        'Cobertura duplex {adj} em {b}',
      ],
      terreno: [
        'Terreno plano no {b}, pronto para construir',
        'Lote {adj} no {b} com projeto aprovado',
      ],
      comercial: ['Sala comercial {adj} no {b}', 'Ponto comercial {adj} em {b}, alto fluxo'],
    }
    const ADJ = [
      'reformado',
      'espaçoso',
      'sofisticado',
      'bem localizado',
      'moderno',
      'charmoso',
      'iluminado',
      'amplo',
    ]

    const FEATURES_POOL = [
      'Piscina',
      'Academia',
      'Salão de festas',
      'Portaria 24h',
      'Churrasqueira',
      'Varanda gourmet',
      'Ar-condicionado',
      'Armários embutidos',
      'Pet friendly',
      'Elevador',
      'Área verde',
      'Playground',
    ]

    const DESCRIPTIONS = {
      apartamento: [
        'Imóvel bem distribuído, sala ampla integrada à cozinha, dormitórios com armários e condomínio com lazer completo.',
        'Pronto para morar: acabamento de qualidade, boa ventilação natural e posição privilegiada no bairro.',
        'Ótima oportunidade para famílias: condomínio seguro, área de lazer completa e região com todo comércio próximo.',
      ],
      casa: [
        'Casa em rua tranquila e arborizada, quintal espaçoso com churrasqueira e espaço para as crianças.',
        'Projeto bem cuidado: amplo living, cozinha planejada e área de serviço separada. Documentação em ordem.',
        'Casa sólida, com jardim, garagem coberta e possibilidade de ampliação nos fundos.',
      ],
      cobertura: [
        'Cobertura com terraço privativo, vista livre e churrasqueira. Acabamento premium em todo o imóvel.',
        'Último andar com piscina privativa, deck e vista panorâmica. Vagas duplas demarcadas.',
      ],
      terreno: [
        'Terreno plano, murado, em rua asfaltada com infraestrutura completa. Ideal para construir sua casa.',
        'Lote em área valorizada, com projeto aprovado e toda documentação regular.',
      ],
      comercial: [
        'Sala comercial em edifício com recepção, elevadores e estacionamento. Pronta para ocupar.',
        'Ponto comercial com alto fluxo de pedestres, vitrine ampla e banheiro de serviço.',
      ],
    }

    const INTEREST_TITLES = [
      'Procuro {type} {purpose} no {b} ou arredores',
      'Família busca {type} {purpose} em {b}',
      'Quero {type} {purpose} com {n} quarto(s) em {b}',
      'Interesse em {type} {purpose} na região do {b}',
    ]
    const INTEREST_NOTES = [
      'Busco um imóvel bem localizado, próximo a escola e mercado. Preciso mudar com urgência.',
      'Casal com um filho; prioridade para condomínio com área de lazer e segurança.',
      'Primeiro imóvel próprio — analiso propostas dentro do orçamento, com financiamento.',
      'Mudança por trabalho: preciso de algo pronto e com vagas de garagem.',
      'Prefiro imóvel reformado, mas avalio boa oportunidade para reformar com calma.',
    ]
    const FEATURE_WORDS = [
      'piscina',
      'academia',
      'varanda',
      'churrasqueira',
      'área gourmet',
      'elevador',
      'pet',
      'quintal',
    ]

    function makePrice(uf, purpose, type) {
      const range = PRICE[uf] || PRICE.SP
      const band = purpose === 'alugar' ? range.rent : range.buy
      let v = band[0] + rnd() * (band[1] - band[0])
      if (type === 'cobertura') v = v * 1.8
      if (type === 'terreno') v = v * 0.55
      if (type === 'comercial') v = v * 0.8
      return roundMoney(v)
    }
    function makeArea(type) {
      if (type === 'terreno') return randInt(200, 720)
      if (type === 'comercial') return randInt(28, 180)
      if (type === 'cobertura') return randInt(120, 320)
      if (type === 'casa') return randInt(90, 260)
      return randInt(42, 145)
    }
    function photoFor(type, i) {
      const queries = {
        apartamento: ['apartment%20building', 'living%20room', 'modern%20kitchen', 'balcony'],
        casa: ['house%20facade', 'backyard', 'cozy%20living%20room', 'home%20garden'],
        cobertura: ['penthouse%20terrace', 'city%20view', 'rooftop%20pool'],
        terreno: ['empty%20lot', 'land%20plot'],
        comercial: ['office%20room', 'storefront', 'commercial%20building'],
      }
      const pool = queries[type] || queries.apartamento
      return (
        'https://img.usecurling.com/p/800/600?q=' +
        pool[i % pool.length] +
        '&color=' +
        ['blue', 'gray', 'orange', 'green'][i % 4]
      )
    }
    function randomDate() {
      const now = Date.now()
      const days = Math.floor(rnd() * 45)
      const hours = randInt(8, 21)
      const dt = new Date(now - days * 86400000)
      dt.setHours(hours, randInt(0, 59), randInt(0, 59), 0)
      return dt.toISOString().replace('T', ' ').slice(0, 19)
    }

    // ---- Contagem seed ativa por UF (busca só FLOOR linhas — basta para decidir) ----
    function countSeed(col, uf) {
      return app.findRecordsByFilter(
        col,
        'is_seed = true && status = {:s} && state = {:uf}',
        '',
        FLOOR,
        0,
        { s: 'ativo', uf: uf },
      ).length
    }

    // ---- Usuários seed: reutiliza os da 0027; cria só se faltar ----
    const usersCol = app.findCollectionByNameOrId('users')
    const propertiesCol = app.findCollectionByNameOrId('properties')
    const interestsCol = app.findCollectionByNameOrId('interests')
    let newUserCounter = 0

    function makeUser(uf, city, profile) {
      newUserCounter++
      const email = 'seed+f' + (300 + newUserCounter) + '@appmeulugar.com.br'
      const rec = new Record(usersCol)
      rec.setEmail(email)
      rec.setPassword('Seed' + randInt(100000, 999999) + '!app')
      rec.setVerified(true)
      rec.set('name', profile === 'corretor' ? 'Corretor Parceiro ' + uf : 'Interessado ' + uf)
      rec.set('profile', profile)
      rec.set('phone', '(61) 9' + randInt(1000, 9999) + '-' + randInt(1000, 9999))
      rec.set('state', uf)
      rec.set('city', city)
      if (profile === 'corretor') {
        rec.set('creci', String(randInt(10000, 99999)) + '-FJ')
        rec.set('creci_uf', uf)
        rec.set('creci_status', 'aprovado')
        rec.set('real_estate', 'Imobiliária Parceira ' + uf)
        rec.set('regions', 'Centro, bairros nobres de ' + city)
      }
      rec.set('is_seed', true)
      app.save(rec)
      return rec
    }

    // ---- Criação de imóveis/demandas para completar o piso da UF ----
    let propsCreated = 0
    let interestsCreated = 0
    let touchedUfs = []

    for (let u = 0; u < UFS.length; u++) {
      const d = UFS[u]
      const uf = d.uf
      const city = d.city
      const hoods = NEIGHBORHOODS[uf] || [city]

      const propCount = countSeed('properties', uf)
      const intCount = countSeed('interests', uf)
      if (propCount >= FLOOR && intCount >= FLOOR) continue // UF já completa — não mexe
      touchedUfs.push(uf + ' (' + propCount + 'i/' + intCount + 'd)')

      // ---------- IMÓVEIS que faltam ----------
      let missingProps = Math.max(0, FLOOR - propCount)
      let brokerIdx = 0
      let brokers = app.findRecordsByFilter(
        'users',
        'is_seed = true && state = {:uf} && profile = {:p}',
        '',
        2,
        0,
        {
          uf: uf,
          p: 'corretor',
        },
      )
      for (let i = 0; i < missingProps; i++) {
        if (brokers.length === 0) brokers = [makeUser(uf, city, 'corretor')]
        const broker = brokers[brokerIdx % brokers.length]
        brokerIdx++

        const type = TYPES[i % TYPES.length]
        const purpose = i % 2 === 0 ? 'comprar' : 'alugar'
        const price = makePrice(uf, purpose, type)
        const bedrooms = type === 'terreno' || type === 'comercial' ? 0 : randInt(1, 4)
        const bathrooms = type === 'terreno' ? 0 : randInt(1, 4)
        const area = makeArea(type)
        const hood = hoods[i % hoods.length]
        const createdAt = randomDate()

        const title = pick(TITLE_TEMPLATES[type])
          .replace('{b}', hood)
          .replace('{adj}', pick(ADJ))
          .replace('{n}', String(bedrooms || 2))

        const feats = []
        const nf = randInt(2, 5)
        for (let f = 0; f < nf; f++) {
          const feat = pick(FEATURES_POOL)
          if (feats.indexOf(feat) === -1) feats.push(feat)
        }
        if (type === 'casa' && feats.indexOf('Quintal') === -1) feats.push('Quintal')
        if (type === 'apartamento' && feats.indexOf('Elevador') === -1) feats.push('Elevador')

        const rec = new Record(propertiesCol)
        rec.set('user_id', broker.id)
        rec.set('title', title)
        rec.set('description', pick(DESCRIPTIONS[type]))
        rec.set('purpose', purpose)
        rec.set('property_type', type)
        rec.set('state', uf)
        rec.set('city', city)
        rec.set('neighborhood', hood)
        rec.set('address', 'Rua ' + pick(ADJ) + ', ' + randInt(100, 2900))
        rec.set('hide_exact_address', rnd() < 0.5)
        rec.set('price', price)
        rec.set(
          'condo_fee',
          purpose === 'alugar' || type === 'apartamento' ? randInt(200, 1200) : 0,
        )
        rec.set('iptu', randInt(0, 400))
        rec.set('area', area)
        rec.set('bedrooms', bedrooms)
        rec.set('bathrooms', bathrooms)
        rec.set('parking_spaces', randInt(0, 2))
        rec.set('features', JSON.stringify(feats))
        rec.set(
          'photos_urls',
          JSON.stringify([photoFor(type, 0), photoFor(type, 1), photoFor(type, 2)]),
        )
        rec.set('status', 'ativo')
        rec.set('is_seed', true)
        rec.set('created', createdAt)
        rec.set('updated', createdAt)
        app.save(rec)
        propsCreated++
      }

      // ---------- INTERESSES (demandas) que faltam ----------
      let missingInts = Math.max(0, FLOOR - intCount)
      let buyers = app.findRecordsByFilter(
        'users',
        'is_seed = true && state = {:uf} && profile = {:p}',
        '',
        2,
        0,
        {
          uf: uf,
          p: 'interessado',
        },
      )
      let buyerIdx = 0
      for (let i = 0; i < missingInts; i++) {
        if (buyers.length === 0) buyers = [makeUser(uf, city, 'interessado')]
        const buyer = buyers[buyerIdx % buyers.length]
        buyerIdx++

        const type = TYPES[(i + 2) % TYPES.length]
        const purpose = i % 2 === 0 ? 'alugar' : 'comprar'
        const bedrooms = type === 'terreno' || type === 'comercial' ? 0 : randInt(1, 4)
        const hood = hoods[i % hoods.length]
        const price = makePrice(uf, purpose, type)
        const maxPrice = purpose === 'alugar' ? roundMoney(price * 1.25) : roundMoney(price * 1.15)
        const createdAt = randomDate()

        const title = pick(INTEREST_TITLES)
          .replace('{type}', type)
          .replace('{purpose}', purpose === 'alugar' ? 'para alugar' : 'para comprar')
          .replace('{b}', hood)
          .replace('{n}', String(bedrooms || 2))

        const prefs = []
        const nprefs = randInt(1, 3)
        for (let p = 0; p < nprefs; p++) {
          const w = pick(FEATURE_WORDS)
          if (prefs.indexOf(w) === -1) prefs.push(w)
        }

        const rec = new Record(interestsCol)
        rec.set('user_id', buyer.id)
        rec.set('title', title)
        rec.set('purpose', purpose)
        rec.set('property_type', type)
        rec.set('state', uf)
        rec.set('city', city)
        rec.set('neighborhoods', hood + ', ' + (hoods[(i + 1) % hoods.length] || hood))
        rec.set('min_price', 0)
        rec.set('max_price', maxPrice)
        rec.set('min_bedrooms', bedrooms > 0 ? bedrooms : 0)
        rec.set('min_bathrooms', bedrooms > 0 ? Math.max(1, bedrooms - 1) : 0)
        rec.set('min_parking_spaces', rnd() < 0.6 ? 1 : 0)
        rec.set('min_area', type === 'terreno' ? 0 : randInt(40, 120))
        rec.set('preferences', JSON.stringify(prefs))
        rec.set('notes', pick(INTEREST_NOTES))
        rec.set('status', 'ativo')
        rec.set('contact_name', buyer.getString('name'))
        rec.set('contact_email', buyer.getString('email'))
        rec.set('contact_phone', buyer.getString('phone'))
        rec.set('is_seed', true)
        rec.set('created', createdAt)
        rec.set('updated', createdAt)
        app.save(rec)
        interestsCreated++
      }
    }

    console.log(
      'seed_floor: ' +
        propsCreated +
        ' imóveis e ' +
        interestsCreated +
        ' demandas criados para completar o piso de ' +
        FLOOR +
        ' por UF. UFs tocadas: ' +
        (touchedUfs.length > 0 ? touchedUfs.join(', ') : 'nenhuma (todas já completas)') +
        '. Usuários seed novos: ' +
        newUserCounter +
        '.',
    )
  },
  (app) => {
    // down: no-op — os registros têm a marca is_seed=true e a remoção em massa
    // é feita pela rota /admin/seed/cleanup (apaga TODOS os seeds de uma vez).
    // Reverter só o complemento do piso sem apagar o restante da 0027 não é
    // distinguível pela marca, então aqui não deletamos nada.
  },
)
