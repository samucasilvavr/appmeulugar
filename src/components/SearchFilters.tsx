import { Input } from '@/components/ui/input'
import { CurrencyInput } from '@/components/CurrencyInput'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SlidersHorizontal, RotateCcw } from 'lucide-react'
import { BRAZILIAN_STATES } from '@/lib/locations'

export interface SearchFiltersProps {
  textSearch: string
  onTextSearchChange: (value: string) => void
  stateUf: string
  onStateUfChange: (value: string) => void
  city: string
  onCityChange: (value: string) => void
  purpose: string
  onPurposeChange: (value: string) => void
  propertyType: string
  onPropertyTypeChange: (value: string) => void
  bedrooms: string
  onBedroomsChange: (value: string) => void
  minPriceFilter: number | ''
  onMinPriceFilterChange: (value: number | '') => void
  maxPriceFilter: number | ''
  onMaxPriceFilterChange: (value: number | '') => void
  availableCities: string[]
  onReset: () => void
}

/**
 * Painel de filtros da busca. Renderizado inline na sidebar do desktop
 * e dentro de um Sheet (gaveta) no mobile, para nunca cobrir os resultados.
 */
export function SearchFilters({
  textSearch,
  onTextSearchChange,
  stateUf,
  onStateUfChange,
  city,
  onCityChange,
  purpose,
  onPurposeChange,
  propertyType,
  onPropertyTypeChange,
  bedrooms,
  onBedroomsChange,
  minPriceFilter,
  onMinPriceFilterChange,
  maxPriceFilter,
  onMaxPriceFilterChange,
  availableCities,
  onReset,
}: SearchFiltersProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b">
        <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          Filtros
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="text-[11px] h-7 px-2 text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3 mr-1" />
          Limpar
        </Button>
      </div>

      {/* Text keyword */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Palavra-chave ou bairro</label>
        <Input
          placeholder="Ex: Pinheiros, varanda, suite..."
          value={textSearch}
          onChange={(e) => onTextSearchChange(e.target.value)}
          className="text-xs h-9"
        />
      </div>

      {/* State */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Estado (UF)</label>
        <Select
          value={stateUf}
          onValueChange={(val) => {
            onStateUfChange(val)
            onCityChange('todas')
          }}
        >
          <SelectTrigger className="text-xs h-9">
            <SelectValue placeholder="Todos os estados" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos" className="text-xs">
              Todos os estados
            </SelectItem>
            {BRAZILIAN_STATES.map((s) => (
              <SelectItem key={s.uf} value={s.uf} className="text-xs">
                {s.name} ({s.uf})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* City */}
      {stateUf !== 'todos' && (
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Cidade</label>
          <Select value={city} onValueChange={onCityChange}>
            <SelectTrigger className="text-xs h-9">
              <SelectValue placeholder="Todas as cidades" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas" className="text-xs">
                Todas as cidades
              </SelectItem>
              {availableCities.map((c) => (
                <SelectItem key={c} value={c} className="text-xs">
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Purpose */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Finalidade</label>
        <Select value={purpose} onValueChange={onPurposeChange}>
          <SelectTrigger className="text-xs h-9">
            <SelectValue placeholder="Todas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos" className="text-xs">
              Todas (Comprar ou Alugar)
            </SelectItem>
            <SelectItem value="comprar" className="text-xs">
              Comprar
            </SelectItem>
            <SelectItem value="alugar" className="text-xs">
              Alugar
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Property Type */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Tipo de Imóvel</label>
        <Select value={propertyType} onValueChange={onPropertyTypeChange}>
          <SelectTrigger className="text-xs h-9">
            <SelectValue placeholder="Todos os tipos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos" className="text-xs">
              Todos os tipos
            </SelectItem>
            <SelectItem value="apartamento" className="text-xs">
              Apartamento
            </SelectItem>
            <SelectItem value="casa" className="text-xs">
              Casa
            </SelectItem>
            <SelectItem value="cobertura" className="text-xs">
              Cobertura
            </SelectItem>
            <SelectItem value="terreno" className="text-xs">
              Terreno
            </SelectItem>
            <SelectItem value="comercial" className="text-xs">
              Comercial
            </SelectItem>
            <SelectItem value="rural" className="text-xs">
              Rural
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bedrooms */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Mínimo de Quartos</label>
        <Select value={bedrooms} onValueChange={onBedroomsChange}>
          <SelectTrigger className="text-xs h-9">
            <SelectValue placeholder="Indiferente" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos" className="text-xs">
              Indiferente
            </SelectItem>
            <SelectItem value="1" className="text-xs">
              1+ quarto
            </SelectItem>
            <SelectItem value="2" className="text-xs">
              2+ quartos
            </SelectItem>
            <SelectItem value="3" className="text-xs">
              3+ quartos
            </SelectItem>
            <SelectItem value="4" className="text-xs">
              4+ quartos
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Price Range (digitado, com formatação BRL) */}
      <div className="space-y-2 pt-2 border-t">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <span className="text-xs font-medium text-foreground">Valor mínimo</span>
            <CurrencyInput
              value={minPriceFilter}
              onChange={onMinPriceFilterChange}
              placeholder="R$ 0,00"
              className="text-xs h-9"
            />
          </div>
          <div className="space-y-1">
            <span className="text-xs font-medium text-foreground">Valor máximo</span>
            <CurrencyInput
              value={maxPriceFilter}
              onChange={onMaxPriceFilterChange}
              placeholder="R$ 3.000.000,00"
              className="text-xs h-9"
            />
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Digite apenas números: 550000 vira R$ 550.000,00 (os 2 últimos dígitos são centavos).
        </p>
      </div>
    </div>
  )
}
