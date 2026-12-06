// 0027 — dados fictícios de lançamento (SEED): imóveis e demandas plausíveis
// concentrados no Distrito Federal, com volume menor nas demais capitais.
//
// DEPENDÊNCIA: o campo is_seed é criado pela migração 0026, que roda antes.
// Tudo é marcado com is_seed = true para que a limpeza em massa do /admin
// (rota em seed_cleanup.pb.js) apague apenas estes registros. NENHUM e-mail é
// disparado: os seeds são criados DIRETO pelo app da migração (sem passar pelos
// hooks onRecord* do JSVM), e mesmo que um dia sejam re-salvos via API, os
// hooks de notificação checam is_seed e pulam.
//
// Idempotência simples: se JÁ existir qualquer registro properties com
// is_seed = true, a migração inteira é no-op (nunca duplica).
//
// Convenções JSVM respeitadas: lógica inline no corpo da migração, nada de
// java.*, DynamicModel com destino sempre que um .all()/.one() é usado.
migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const propertiesCol = app.findCollectionByNameOrId('properties')
    const interestsCol = app.findCollectionByNameOrId('interests')

    // ---- Idempotência: se já existe QUALQUER seed, sai sem fazer nada. ----
    const existing = app.findRecordsByFilter('properties', 'is_seed = true', '', 1, 0)
    if (existing.length > 0) {
      console.log('seed_launch: seeds já existem — nada a fazer.')
      return
    }

    // PRNG determinístico (mulberry32) — execução repetida gera o mesmo conjunto.
    let seedState = 20261205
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

    // ---- Distribuição por capital: DF domina; SP/RJ altos; norte pequeno. ----
    const DISTRIBUTION = [
      { uf: 'DF', city: 'Brasília', weight: 40 },
      { uf: 'SP', city: 'São Paulo', weight: 22 },
      { uf: 'RJ', city: 'Rio de Janeiro', weight: 16 },
      { uf: 'MG', city: 'Belo Horizonte', weight: 10 },
      { uf: 'RS', city: 'Porto Alegre', weight: 8 },
      { uf: 'PR', city: 'Curitiba', weight: 8 },
      { uf: 'BA', city: 'Salvador', weight: 6 },
      { uf: 'PE', city: 'Recife', weight: 6 },
      { uf: 'CE', city: 'Fortaleza', weight: 6 },
      { uf: 'GO', city: 'Goiânia', weight: 5 },
      { uf: 'SC', city: 'Florianópolis', weight: 4 },
      { uf: 'ES', city: 'Vitória', weight: 4 },
      { uf: 'MT', city: 'Cuiabá', weight: 3 },
      { uf: 'MS', city: 'Campo Grande', weight: 3 },
      { uf: 'PA', city: 'Belém', weight: 4 },
      { uf: 'AM', city: 'Manaus', weight: 4 },
      { uf: 'MA', city: 'São Luís', weight: 3 },
      { uf: 'RN', city: 'Natal', weight: 3 },
      { uf: 'PB', city: 'João Pessoa', weight: 3 },
      { uf: 'AL', city: 'Maceió', weight: 3 },
      { uf: 'SE', city: 'Aracaju', weight: 2 },
      { uf: 'PI', city: 'Teresina', weight: 2 },
      { uf: 'TO', city: 'Palmas', weight: 3 },
      { uf: 'RO', city: 'Porto Velho', weight: 2 },
      { uf: 'AC', city: 'Rio Branco', weight: 2 },
      { uf: 'AP', city: 'Macapá', weight: 2 },
      { uf: 'RR', city: 'Boa Vista', weight: 2 },
    ]
    const WEIGHT_TOTAL = DISTRIBUTION.reduce((s, d) => s + d.weight, 0)

    // ---- Bairros reais por capital ----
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
      SC: [
        'Centro',
        'Lagoa da Conceição',
        'Jurerê Internacional',
        'Campeche',
        'Coqueiros',
        'Canasvieiras',
      ],
    }

    // ---- Faixas de preço (venda R$ / aluguel R$) por capital — plausíveis ----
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

    const TYPES = [
      { type: 'apartamento', w: 5 },
      { type: 'casa', w: 3 },
      { type: 'cobertura', w: 1 },
      { type: 'terreno', w: 1 },
      { type: 'comercial', w: 1 },
    ]
    const TYPES_TOTAL = TYPES.reduce((s, t) => s + t.w, 0)
    function pickType() {
      let roll = rnd() * TYPES_TOTAL
      for (var i = 0; i < TYPES.length; i++) {
        roll -= TYPES[i].w
        if (roll <= 0) return TYPES[i].type
      }
      return 'apartamento'
    }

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

    function roundMoney(v) {
      return Math.round(v / 100) * 100
    }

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

    // ---- Usuários de sistema (contas seed, sem e-mail de pessoas reais) ----
    let userCounter = 0
    function makeUser(uf, city, profile) {
      userCounter++
      const suffix = String(userCounter).padStart(3, '0')
      const email = 'seed+' + suffix + '@appmeulugar.com.br'
      const exists = app.findRecordsByFilter('users', 'email = {:e}', '', 1, 0, { e: email })
      if (exists.length > 0) return exists[0]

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

    // ---- Criação das contas por UF (2 corretores + 2 interessados por UF) ----
    const usersByUf = {}
    for (const d of DISTRIBUTION) {
      const city = d.city
      usersByUf[d.uf] = {
        broker1: makeUser(d.uf, city, 'corretor'),
        broker2: makeUser(d.uf, city, 'corretor'),
        buyer1: makeUser(d.uf, city, 'interessado'),
        buyer2: makeUser(d.uf, city, 'interessado'),
      }
    }

    // ---- Datas espalhadas nos últimos 45 dias ----
    function randomDate() {
      const now = Date.now()
      const days = Math.floor(rnd() * 45)
      const hours = randInt(8, 21)
      const dt = new Date(now - days * 86400000)
      dt.setHours(hours, randInt(0, 59), randInt(0, 59), 0)
      return dt.toISOString().replace('T', ' ').slice(0, 19)
    }

    // ---- IMÓVEIS ----
    const TOTAL_PROPS = 160
    let propsCreated = 0
    for (const d of DISTRIBUTION) {
      // DF ≈ 37; SP ≈ 20; RJ ≈ 15; … demais proporcionais ao peso (total ≈ 160)
      const count = Math.max(2, Math.round((d.weight / WEIGHT_TOTAL) * TOTAL_PROPS))
      const uf = d.uf
      const city = d.city
      const u = usersByUf[uf]
      const hoods = NEIGHBORHOODS[uf] || [city]

      for (let i = 0; i < count; i++) {
        if (propsCreated >= TOTAL_PROPS) break
        const type = pickType()
        const purpose = rnd() < 0.62 ? 'comprar' : 'alugar'
        const price = makePrice(uf, purpose, type)
        const bedrooms = type === 'terreno' ? 0 : type === 'comercial' ? 0 : randInt(1, 4)
        const bathrooms = type === 'terreno' ? 0 : randInt(1, 4)
        const area = makeArea(type)
        const hood = hoods[i % hoods.length]
        const broker = rnd() < 0.5 ? u.broker1 : u.broker2
        const createdAt = randomDate()

        const title = pick(TITLE_TEMPLATES[type])
          .replace('{b}', hood)
          .replace('{adj}', pick(ADJ))
          .replace('{n}', String(bedrooms || 2))
        const desc = pick(DESCRIPTIONS[type])

        const feats = []
        const nf = randInt(2, 5)
        for (let f = 0; f < nf; f++) {
          const feat = pick(FEATURES_POOL)
          if (feats.indexOf(feat) === -1) feats.push(feat)
        }
        if (type === 'casa' && feats.indexOf('Quintal') === -1) feats.push('Quintal')
        if (type === 'apartamento' && feats.indexOf('Elevador') === -1) feats.push('Elevador')

        const photos = [photoFor(type, 0), photoFor(type, 1), photoFor(type, 2)]

        const rec = new Record(propertiesCol)
        rec.set('user_id', broker.id)
        rec.set('title', title)
        rec.set('description', desc)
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
        rec.set('photos_urls', JSON.stringify(photos))
        rec.set('status', 'ativo')
        rec.set('is_seed', true)
        rec.set('created', createdAt)
        rec.set('updated', createdAt)
        app.save(rec)
        propsCreated++
      }
    }

    // ---- INTERESSES (demandas "em procura") ----
    const TOTAL_INTERESTS = 100
    let interestsCreated = 0
    for (const d of DISTRIBUTION) {
      const count = Math.max(1, Math.round((d.weight / WEIGHT_TOTAL) * TOTAL_INTERESTS))
      const uf = d.uf
      const city = d.city
      const u = usersByUf[uf]
      const hoods = NEIGHBORHOODS[uf] || [city]

      for (let i = 0; i < count; i++) {
        if (interestsCreated >= TOTAL_INTERESTS) break
        const type = pickType()
        const purpose = rnd() < 0.6 ? 'comprar' : 'alugar'
        const bedrooms = type === 'terreno' ? 0 : randInt(1, 4)
        const hood = hoods[i % hoods.length]
        const buyer = rnd() < 0.5 ? u.buyer1 : u.buyer2
        const price = makePrice(uf, purpose, type)
        const maxPrice = purpose === 'alugar' ? roundMoney(price * 1.25) : roundMoney(price * 1.15)
        const createdAt = randomDate()

        const title = pick(INTEREST_TITLES)
          .replace('{type}', type)
          .replace('{purpose}', purpose === 'alugar' ? 'para alugar' : 'para comprar')
          .replace('{b}', hood)
          .replace('{n}', String(bedrooms || 2))

        // Preferências ligadas ao tipo escolhido (para parecer demanda real).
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
      'seed_launch: ' +
        propsCreated +
        ' imóveis e ' +
        interestsCreated +
        ' demandas criados (is_seed = true), sem disparo de e-mail.',
    )
  },
  (app) => {
    // down: remove tudo que a up criou (mesma marca is_seed).
    const collections = [
      'favorites',
      'presentations',
      'chats',
      'messages',
      'properties',
      'interests',
      'users',
    ]
    for (var i = 0; i < collections.length; i++) {
      try {
        var rows = app.findRecordsByFilter(collections[i], 'is_seed = true', '-created', 500, 0)
        for (var j = 0; j < rows.length; j++) {
          try {
            app.delete(rows[j])
          } catch (_) {}
        }
      } catch (_) {}
    }
  },
)
