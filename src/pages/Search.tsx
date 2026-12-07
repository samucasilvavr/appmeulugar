import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { PropertyCard } from '@/components/PropertyCard'
import { InterestCard } from '@/components/InterestCard'
import { SearchFilters } from '@/components/SearchFilters'
import { getPropertiesPaged } from '@/services/properties'
import { getInterestsPaged } from '@/services/interests'
import type { PropertyRecord, InterestRecord } from '@/types/database'
import { getCitiesForState } from '@/lib/locations'

// Busca pública carrega TODAS as páginas de resultados ativos (não só as
// primeiras N) — senão capitais fora do recorte -created ficam sem resultados.
const FETCH_PAGE_SIZE = 200

async function fetchAllActive<T>(
  fetchPage: (page: number, perPage: number) => Promise<{ items: T[]; totalItems: number }>,
): Promise<T[]> {
  const first = await fetchPage(1, FETCH_PAGE_SIZE)
  const items = [...first.items]
  const totalPages = Math.min(
    Math.ceil(first.totalItems / FETCH_PAGE_SIZE),
    Math.ceil(1000 / FETCH_PAGE_SIZE),
  )
  for (let page = 2; page <= totalPages; page++) {
    const next = await fetchPage(page, FETCH_PAGE_SIZE)
    items.push(...next.items)
  }
  return items
}
import { SlidersHorizontal, Building2, HeartHandshake } from 'lucide-react'

export default function SearchPage() {
  const [searchParams] = useSearchParams()

  const initialTab = searchParams.get('tipo') === 'imoveis' ? 'imoveis' : 'interesses'
  const [tab, setTab] = useState<'interesses' | 'imoveis'>(initialTab)

  // Filters (inicializados pela URL: /buscar?tipo=interesses&uf=SP&cidade=...)
  const [stateUf, setStateUf] = useState<string>(searchParams.get('uf') || 'todos')
  const [city, setCity] = useState<string>(searchParams.get('cidade') || 'todas')
  const [purpose, setPurpose] = useState<string>(searchParams.get('finalidade') || 'todos')
  const [propertyType, setPropertyType] = useState<string>(
    searchParams.get('tipo_imovel') || 'todos',
  )
  const [bedrooms, setBedrooms] = useState<string>(searchParams.get('quartos') || 'todos')
  const [textSearch, setTextSearch] = useState<string>(searchParams.get('q') || '')
  const [minPriceFilter, setMinPriceFilter] = useState<number | ''>('')
  const [maxPriceFilter, setMaxPriceFilter] = useState<number | ''>('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [properties, setProperties] = useState<PropertyRecord[]>([])
  const [interests, setInterests] = useState<InterestRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const [propsData, interestsData] = await Promise.all([
          fetchAllActive((p, pp) => getPropertiesPaged(p, pp, 'status = "ativo"', '-created')),
          fetchAllActive((p, pp) => getInterestsPaged(p, pp, 'status = "ativo"', '-created')),
        ])
        setProperties(propsData)
        setInterests(interestsData)
      } catch (err) {
        console.error('Error fetching search records:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleResetFilters = () => {
    setStateUf('todos')
    setCity('todas')
    setPurpose('todos')
    setPropertyType('todos')
    setBedrooms('todos')
    setMinPriceFilter('')
    setMaxPriceFilter('')
    setTextSearch('')
  }

  // Filter properties client-side based on loaded active properties
  const filteredProperties = properties.filter((p) => {
    if (stateUf !== 'todos' && p.state.toUpperCase() !== stateUf.toUpperCase()) return false
    if (city !== 'todas' && p.city.toLowerCase() !== city.toLowerCase()) return false
    if (purpose !== 'todos' && p.purpose !== purpose) return false
    if (propertyType !== 'todos' && p.property_type !== propertyType) return false
    if (bedrooms !== 'todos') {
      const minBeds = Number(bedrooms)
      if ((p.bedrooms || 0) < minBeds) return false
    }
    if (maxPriceFilter !== '' && p.price > maxPriceFilter) return false
    if (minPriceFilter !== '' && p.price < minPriceFilter) return false
    if (textSearch.trim()) {
      const q = textSearch.toLowerCase()
      const inTitle = p.title.toLowerCase().includes(q)
      const inDesc = (p.description || '').toLowerCase().includes(q)
      const inNeigh = (p.neighborhood || '').toLowerCase().includes(q)
      if (!inTitle && !inDesc && !inNeigh) return false
    }
    return true
  })

  // Filter interests client-side
  const filteredInterests = interests.filter((i) => {
    if (stateUf !== 'todos' && i.state.toUpperCase() !== stateUf.toUpperCase()) return false
    if (city !== 'todas' && i.city.toLowerCase() !== city.toLowerCase()) return false
    if (purpose !== 'todos' && i.purpose !== purpose) return false
    if (propertyType !== 'todos' && i.property_type !== propertyType) return false
    if (bedrooms !== 'todos') {
      const minBeds = Number(bedrooms)
      if ((i.min_bedrooms || 0) < minBeds) return false
    }
    if (maxPriceFilter !== '' && i.max_price > maxPriceFilter) return false
    if (minPriceFilter !== '' && (i.max_price || 0) < minPriceFilter) return false
    if (textSearch.trim()) {
      const q = textSearch.toLowerCase()
      const inTitle = i.title.toLowerCase().includes(q)
      const inNotes = (i.notes || '').toLowerCase().includes(q)
      const inNeigh = (i.neighborhoods || '').toLowerCase().includes(q)
      if (!inTitle && !inNotes && !inNeigh) return false
    }
    return true
  })

  const availableCities = stateUf !== 'todos' ? getCitiesForState(stateUf) : []

  return (
    <div className="container mx-auto px-4 sm:px-6 py-8">
      {/* Header and Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Resultados da Busca
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Encontre o que os compradores buscam ou explore o catálogo de imóveis anunciados
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
          <Button
            size="sm"
            variant={tab === 'interesses' ? 'default' : 'ghost'}
            onClick={() => setTab('interesses')}
            className="text-xs font-semibold gap-1.5"
          >
            <HeartHandshake className="h-4 w-4" />
            Demandas ({filteredInterests.length})
          </Button>
          <Button
            size="sm"
            variant={tab === 'imoveis' ? 'default' : 'ghost'}
            onClick={() => setTab('imoveis')}
            className="text-xs font-semibold gap-1.5"
          >
            <Building2 className="h-4 w-4" />
            Imóveis ({filteredProperties.length})
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* FILTERS SIDEBAR (desktop only, sempre ao lado — nunca por cima dos resultados) */}
        <aside className="hidden lg:block lg:col-span-1 bg-card p-5 rounded-xl border shadow-sm">
          <SearchFilters
            textSearch={textSearch}
            onTextSearchChange={setTextSearch}
            stateUf={stateUf}
            onStateUfChange={setStateUf}
            city={city}
            onCityChange={setCity}
            purpose={purpose}
            onPurposeChange={setPurpose}
            propertyType={propertyType}
            onPropertyTypeChange={setPropertyType}
            bedrooms={bedrooms}
            onBedroomsChange={setBedrooms}
            minPriceFilter={minPriceFilter}
            onMinPriceFilterChange={setMinPriceFilter}
            maxPriceFilter={maxPriceFilter}
            onMaxPriceFilterChange={setMaxPriceFilter}
            availableCities={availableCities}
            onReset={handleResetFilters}
          />
        </aside>

        {/* RESULTS GRID */}
        <div className="lg:col-span-3 min-w-0">
          {/* Botão de filtros no mobile — abre gaveta, não empilha sobre a lista */}
          <div className="lg:hidden mb-4">
            <Button variant="outline" size="sm" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filtros
            </Button>
          </div>

          {loading ? (
            <div className="py-20 text-center text-sm text-muted-foreground">
              Carregando resultados...
            </div>
          ) : tab === 'interesses' ? (
            filteredInterests.length === 0 ? (
              <div className="py-16 text-center bg-card rounded-xl border border-dashed p-8 space-y-3">
                <HeartHandshake className="h-10 w-10 text-muted-foreground mx-auto stroke-1" />
                <h3 className="font-semibold text-base text-foreground">
                  Nenhuma demanda encontrada com estes filtros
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Tente ajustar a cidade, finalidade ou valor máximo para ver mais opções.
                </p>
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  Limpar filtros
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredInterests.map((interest) => (
                  <InterestCard key={interest.id} interest={interest} />
                ))}
              </div>
            )
          ) : filteredProperties.length === 0 ? (
            <div className="py-16 text-center bg-card rounded-xl border border-dashed p-8 space-y-3">
              <Building2 className="h-10 w-10 text-muted-foreground mx-auto stroke-1" />
              <h3 className="font-semibold text-base text-foreground">
                Nenhum imóvel encontrado com estes filtros
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Tente ajustar os critérios de busca ou remover alguns filtros.
              </p>
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Limpar filtros
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Sheet (gaveta lateral) */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="left" className="w-[85vw] max-w-xs overflow-y-auto p-5">
          <SheetHeader className="p-0">
            <SheetTitle className="sr-only">Filtros de busca</SheetTitle>
          </SheetHeader>
          <SearchFilters
            textSearch={textSearch}
            onTextSearchChange={setTextSearch}
            stateUf={stateUf}
            onStateUfChange={setStateUf}
            city={city}
            onCityChange={setCity}
            purpose={purpose}
            onPurposeChange={setPurpose}
            propertyType={propertyType}
            onPropertyTypeChange={setPropertyType}
            bedrooms={bedrooms}
            onBedroomsChange={setBedrooms}
            minPriceFilter={minPriceFilter}
            onMinPriceFilterChange={setMinPriceFilter}
            maxPriceFilter={maxPriceFilter}
            onMaxPriceFilterChange={setMaxPriceFilter}
            availableCities={availableCities}
            onReset={handleResetFilters}
          />
        </SheetContent>
      </Sheet>
    </div>
  )
}
